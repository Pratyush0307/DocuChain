'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const DocuChainContract = require('../lib/docuchain-contract');

const VALID_HASH_1 = 'a'.repeat(64);
const VALID_HASH_2 = 'b'.repeat(64);

function createMockContext({ mspId = 'Org1MSP', clientId = 'x509::issuer1', role = 'ISSUER' } = {}) {
  const worldState = new Map();
  const historyMap = new Map();
  const events = [];
  let txCounter = 0;

  return {
    events,
    clientIdentity: {
      getMSPID: () => mspId,
      getID: () => clientId,
      getAttributeValue: (attr) => (attr === 'role' ? role : null),
    },
    stub: {
      createCompositeKey: (objectType, attrs) => `${objectType}:${attrs.join(':')}`,
      getTxID: () => `tx-${++txCounter}`,
      getTxTimestamp: () => ({ seconds: { low: 1795700000 }, nanos: 0 }),
      getState: async (key) => worldState.get(key) || Buffer.alloc(0),
      putState: async (key, value) => {
        worldState.set(key, value);
        const list = historyMap.get(key) || [];
        list.push({
          txId: `tx-${txCounter}`,
          timestamp: { seconds: { low: 1795700000 }, nanos: 0 },
          isDelete: false,
          value,
        });
        historyMap.set(key, list);
      },
      setEvent: (name, payload) => {
        events.push({ name, payload: JSON.parse(payload.toString('utf8')) });
      },
      getHistoryForKey: async (key) => {
        const items = historyMap.get(key) || [];
        let index = 0;
        return {
          next: async () => {
            if (index < items.length) {
              return { value: items[index++], done: false };
            }
            return { done: true };
          },
          close: async () => {},
        };
      },
    },
  };
}

test('DocuChainContract unit tests (mocked Fabric context)', async () => {
  const contract = new DocuChainContract();
  const issuerCtx = createMockContext({ mspId: 'Org1MSP', role: 'ISSUER' });
  const adminCtx = createMockContext({ mspId: 'Org1MSP', clientId: 'x509::Admin@org1', role: 'ADMIN' });
  const verifierCtx = createMockContext({ mspId: 'Org2MSP', clientId: 'x509::verifier1', role: 'VERIFIER' });
  // Share underlying stub state across mock contexts
  verifierCtx.stub.getState = issuerCtx.stub.getState;
  verifierCtx.stub.getHistoryForKey = issuerCtx.stub.getHistoryForKey;
  adminCtx.stub.getState = issuerCtx.stub.getState;
  adminCtx.stub.putState = issuerCtx.stub.putState;
  adminCtx.stub.getHistoryForKey = issuerCtx.stub.getHistoryForKey;

  // Test 1: Register document
  const regRaw = await contract.registerDocument(
    issuerCtx,
    'DOC-2026-001',
    VALID_HASH_1,
    'UNIV-REGISTRAR',
    'ACADEMIC_CERTIFICATE'
  );
  const reg = JSON.parse(regRaw);
  assert.equal(reg.documentId, 'DOC-2026-001');
  assert.equal(reg.documentHash, VALID_HASH_1);
  assert.equal(reg.status, 'ACTIVE');
  assert.ok(reg.txId);

  // Test 2: Retrieve document
  const getRaw = await contract.getDocument(verifierCtx, 'DOC-2026-001');
  const doc = JSON.parse(getRaw);
  assert.equal(doc.found, true);
  assert.equal(doc.documentHash, VALID_HASH_1);

  // Test 3: Verify unchanged document -> MATCH
  const matchRaw = await contract.verifyDocument(verifierCtx, 'DOC-2026-001', VALID_HASH_1);
  const matchRes = JSON.parse(matchRaw);
  assert.equal(matchRes.result, 'MATCH');
  assert.equal(matchRes.valid, true);

  // Test 4: Verify modified document -> MISMATCH
  const mismatchRaw = await contract.verifyDocument(verifierCtx, 'DOC-2026-001', VALID_HASH_2);
  const mismatchRes = JSON.parse(mismatchRaw);
  assert.equal(mismatchRes.result, 'MISMATCH');
  assert.equal(mismatchRes.valid, false);

  // Test 5: Duplicate registration rejected
  await assert.rejects(
    () =>
      contract.registerDocument(
        issuerCtx,
        'DOC-2026-001',
        VALID_HASH_1,
        'UNIV-REGISTRAR',
        'ACADEMIC_CERTIFICATE'
      ),
    /Duplicate document/
  );

  // Test 6: Invalid hash rejected
  await assert.rejects(
    () =>
      contract.registerDocument(
        issuerCtx,
        'DOC-2026-002',
        'not-a-valid-sha256',
        'UNIV-REGISTRAR',
        'ACADEMIC_CERTIFICATE'
      ),
    /64-character SHA-256/
  );

  // Test 7: Unauthorized revoke rejected, then ADMIN revoke succeeds
  await assert.rejects(
    () => contract.revokeDocument(verifierCtx, 'DOC-2026-001', 'Unauthorized attempt'),
    /Unauthorized/
  );
  await assert.rejects(
    () => contract.revokeDocument(issuerCtx, 'DOC-2026-001', 'Non-admin issuer attempt'),
    /Unauthorized/
  );
  await assert.rejects(
    () => contract.registerDocument(verifierCtx, 'DOC-2026-999', VALID_HASH_1, 'V', 'TYPE'),
    /Unauthorized/
  );

  const revokeRaw = await contract.revokeDocument(adminCtx, 'DOC-2026-001', 'Superseded by re-issue');
  const revoked = JSON.parse(revokeRaw);
  assert.equal(revoked.status, 'REVOKED');
  assert.equal(revoked.documentHash, VALID_HASH_1);

  const postRevokeVerify = JSON.parse(
    await contract.verifyDocument(verifierCtx, 'DOC-2026-001', VALID_HASH_1)
  );
  assert.equal(postRevokeVerify.result, 'REVOKED');
  assert.equal(postRevokeVerify.valid, false);

  // Test 8: Transaction history & missing document graceful check
  const historyRes = JSON.parse(await contract.getDocumentHistory(verifierCtx, 'DOC-2026-001'));
  assert.equal(historyRes.historySupported, true);
  assert.equal(historyRes.history.length, 2);

  const missingDoc = JSON.parse(await contract.getDocument(verifierCtx, 'DOC-MISSING-999'));
  assert.equal(missingDoc.found, false);
});
