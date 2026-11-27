import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const FRONTEND_URL = process.env.DOCUCHAIN_FRONTEND_URL || 'http://localhost:5173';
const DEV_PASSWORD = process.env.DOCUCHAIN_DEV_SEED_PASSWORD || 'DocuChain@2026';
const SCREENSHOT_DIR = path.resolve('test-results/screenshots');

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'docuchain-pw-'));
const originalFile = path.join(tmpDir, 'qa_original.txt');
const tamperedFile = path.join(tmpDir, 'qa_tampered.txt');
fs.writeFileSync(originalFile, 'DocuChain Playwright E2E Original Document Content\n');
fs.writeFileSync(tamperedFile, 'DocuChain Playwright E2E TAMPERED Document Content\n');

const docId = `DOC-PW-${Date.now().toString(36).toUpperCase()}`;

const consoleErrors = [];
const pageErrors = [];
const serverErrors = [];

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1366, height: 860 } });
const page = await context.newPage();

page.on('console', (msg) => {
  if (msg.type() === 'error') {
    consoleErrors.push(msg.text());
  }
});
page.on('pageerror', (err) => {
  pageErrors.push(err.message);
});
page.on('response', (res) => {
  if (res.status() >= 500) {
    serverErrors.push(`${res.status()} ${res.url()}`);
  }
});

try {
  // 1. Open application
  await page.goto(FRONTEND_URL, { waitUntil: 'networkidle' });
  await page.getByText('API: Online').waitFor({ timeout: 10000 });
  await page.getByText('Fabric: Connected').waitFor({ timeout: 10000 });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01_home_unauthenticated.png'), fullPage: true });
  console.log('[PASS] 1. App loaded, API: Online & Fabric: Connected');

  // 2. Login as ISSUER
  await page.getByRole('link', { name: 'Sign In' }).first().click();
  await page.getByPlaceholder('issuer@docuchain.local').fill('issuer@docuchain.local');
  await page.getByPlaceholder('••••••••').fill(DEV_PASSWORD);
  await page.getByRole('button', { name: 'Sign In' }).click();
  await page.getByText('Security & Verification Overview').waitFor({ timeout: 10000 });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02_dashboard_issuer.png'), fullPage: true });
  console.log('[PASS] 2. Logged in as ISSUER & Dashboard loaded');

  // 3. Register a test document
  await page.getByRole('link', { name: 'Register Document' }).click();
  await page.getByPlaceholder('e.g., Bachelor of Science Degree').fill('Playwright E2E Certificate');
  await page.getByPlaceholder('Auto-generated if blank (e.g. DOC-2026-001)').fill(docId);
  await page.locator('input[type="file"]').setInputFiles(originalFile);
  await page.getByRole('button', { name: 'Register Fingerprint' }).click();
  await page.getByText('Document Registered on Hyperledger Fabric').waitFor({ timeout: 20000 });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03_register_success.png'), fullPage: true });
  console.log(`[PASS] 3. Registered ${docId} via UI`);

  // 4. Verify original document -> MATCH
  await page.getByRole('link', { name: 'Verify Document' }).click();
  await page.getByPlaceholder('e.g., DOC-2026-001').fill(docId);
  await page.locator('input[type="file"]').setInputFiles(originalFile);
  await page.getByRole('button', { name: 'Verify Against Ledger' }).click();
  await page.getByText('Verification Result: MATCH').waitFor({ timeout: 15000 });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04_verify_match.png'), fullPage: true });
  console.log('[PASS] 4. Verified original document -> MATCH');

  // 5. Verify tampered document -> MISMATCH
  await page.locator('input[type="file"]').setInputFiles(tamperedFile);
  await page.getByRole('button', { name: 'Verify Against Ledger' }).click();
  await page.getByText('Verification Result: MISMATCH').waitFor({ timeout: 15000 });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05_verify_mismatch.png'), fullPage: true });
  console.log('[PASS] 5. Verified tampered document -> MISMATCH');

  // 6. Open document history & confirm Revoke button hidden for ISSUER
  await page.getByRole('link', { name: 'Document History' }).click();
  const row = page.locator('tr', { hasText: docId });
  await row.waitFor({ timeout: 10000 });
  assert.equal(await row.getByRole('button', { name: 'Revoke' }).count(), 0);
  await row.getByRole('button', { name: 'History' }).click();
  await page.getByText(`Immutable Ledger History — ${docId}`).waitFor({ timeout: 10000 });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06_history_modal.png'), fullPage: true });
  console.log('[PASS] 6. Opened ledger history & verified Revoke hidden for ISSUER');

  // 7. Sign out and login as ADMIN
  await page.getByRole('button', { name: 'Sign Out' }).click();
  await page.getByPlaceholder('issuer@docuchain.local').fill('admin@docuchain.local');
  await page.getByPlaceholder('••••••••').fill(DEV_PASSWORD);
  await page.getByRole('button', { name: 'Sign In' }).click();
  await page.getByText('Security & Verification Overview').waitFor({ timeout: 10000 });

  // 8. Revoke document as ADMIN
  await page.getByRole('link', { name: 'Document History' }).click();
  const adminRow = page.locator('tr', { hasText: docId });
  await adminRow.waitFor({ timeout: 10000 });
  page.once('dialog', async (dialog) => {
    await dialog.accept('Playwright E2E revocation test');
  });
  await adminRow.getByRole('button', { name: 'Revoke' }).click();
  await adminRow.getByText('REVOKED').waitFor({ timeout: 15000 });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07_admin_revoked.png'), fullPage: true });
  console.log('[PASS] 7. Admin revoked document via UI -> REVOKED');

  // 9. Verify revoked document -> REVOKED
  await page.getByRole('link', { name: 'Verify Document' }).click();
  await page.getByPlaceholder('e.g., DOC-2026-001').fill(docId);
  await page.locator('input[type="file"]').setInputFiles(originalFile);
  await page.getByRole('button', { name: 'Verify Against Ledger' }).click();
  await page.getByText('Verification Result: REVOKED').waitFor({ timeout: 15000 });
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '08_verify_revoked.png'), fullPage: true });
  console.log('[PASS] 8. Verified revoked document -> REVOKED');

  // 10. Logout
  await page.getByRole('button', { name: 'Sign Out' }).click();
  await page.getByText('DocuChain Sign In').waitFor({ timeout: 10000 });
  console.log('[PASS] 9. Logged out cleanly');

  assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join('; ')}`);
  assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join('; ')}`);
  assert.equal(serverErrors.length, 0, `5xx responses: ${serverErrors.join('; ')}`);
  console.log('[PASS] 10. Zero console errors, page errors, or 5xx responses');
} finally {
  await browser.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
