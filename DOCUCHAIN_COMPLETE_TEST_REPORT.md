# DocuChain — Complete Project Testing, Validation & Verification Report

**Report Date:** 2026-11-27 (22:36 IST)  
**Project:** DocuChain — Blockchain-Based Document Integrity Verification System Using Hyperledger Fabric  
**Repository Path:** `D:\Study\4th year\BFWHF\DocuChain` (WSL2 Fabric path: `/home/pratyush/DocuChain`)

---

## 1. Project Overview

**DocuChain** is an enterprise document integrity verification platform. Original documents are stored securely off-chain, while their SHA-256 cryptographic fingerprints, issuer metadata, status (`ACTIVE` / `REVOKED`), and immutable audit history are recorded on **Hyperledger Fabric 2.5.16**.

| Layer | Technology |
| --- | --- |
| **Frontend** | React 18, TypeScript, Vite 6, Tailwind CSS v4, React Router, Axios, Lucide React |
| **Backend** | Python 3.11.8, FastAPI, Uvicorn, SQLAlchemy 2.x, Pydantic Settings |
| **Database** | PostgreSQL 16 (`postgres:16-alpine` on host port `5433`) |
| **Blockchain** | Hyperledger Fabric 2.5.16, Fabric CA 1.5.17, JavaScript Chaincode (`fabric-contract-api`) |
| **Fabric Service** | Node.js v24.14.0, Express, `@hyperledger/fabric-gateway`, `@grpc/grpc-js` |
| **Auth & Security** | JWT (`python-jose`), `pbkdf2_sha256` (`passlib`), RBAC (`ISSUER`, `VERIFIER`, `ADMIN`), SHA-256 (`hashlib`) |
| **Browser E2E** | Playwright 1.65.1 (Chromium headless) |

---

## 2. Executive Test Summary

| Metric | Count |
| --- | --- |
| **Total Test Cases** | **42** |
| **Passed** | **41** |
| **Failed** | **1** (`pip-audit` Python dependency vulnerability scan) |
| **Blocked** | **0** |
| **Not Run** | **0** |
| **Pass Percentage** | **97.6%** (`41 / (41 + 1) × 100`) |

> **QA Audit Verification:** Every referenced log in `test-results/` and all 8 screenshots in `test-results/screenshots/` were independently inspected. PostgreSQL contains only the 3 seeded dev accounts and 3 isolated E2E test documents (`DOC-E2E-AD200562`, `DOC-E2E-684C4663`, `DOC-PW-MWZ8GPR4`), with zero secrets, private keys, or JWTs exposed in any report, log, or screenshot.

---

## 3. Environment and Infrastructure Validation

Re-verified on **2026-11-27 22:26–22:35 IST**:

| Test ID | Component | Command / Check | Actual Result | Status |
| --- | --- | --- | --- | --- |
| `INF-01` | Docker Context | `docker context show` | `desktop-linux` | **PASS** |
| `INF-02` | PostgreSQL Readiness | `docker exec docuchain-postgres pg_isready -U docuchain_user -d docuchain` | `/run/postgresql:5432 - accepting connections` | **PASS** |
| `INF-03` | PostgreSQL Auth | `docker exec docuchain-postgres psql -U docuchain_user -d docuchain -c "SELECT current_database(), current_user;"` | `docuchain \| docuchain_user` | **PASS** |
| `INF-04` | SQLAlchemy Engine | `.\.venv\Scripts\python.exe -c "from app.db.session import engine; ..."` | `('docuchain', 'docuchain_user')` | **PASS** |
| `INF-05` | Fabric 2.5.16 Network | `wsl bash -c "docker ps ..."` | `peer0.org1`, `peer0.org2`, `orderer`, `ca_org1`, `ca_org2`, `ca_orderer`, and both `dev-peer0.*-docuchain_1.0` containers **Up** | **PASS** |

---

## 4. Backend Test Results

Executed via `backend\.venv\Scripts\python.exe -m pytest -v` (`8 passed` in `8.72s`, evidence: [pytest.log](test-results/pytest.log)):

| Test ID | Test Case | Expected Result | Actual Result | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| `BE-01` | Health endpoints (`/`, `/health`, `/api/v1/health`) | HTTP 200 with service status | All 3 endpoints returned HTTP 200 | **PASS** | [pytest.log](test-results/pytest.log) |
| `BE-02` | SHA-256 streaming & bytes hashing | 64-char hex digest, deterministic | Streamed & bytes digests match | **PASS** | [pytest.log](test-results/pytest.log) |
| `BE-03` | SHA-256 edge cases (empty, binary PDF, 2.5 MB) | Exact standard digests | Empty = `e3b0c442...`, 2.5 MB matches | **PASS** | [pytest.log](test-results/pytest.log) |
| `BE-04` | Upload validation & sanitization | Reject `.exe` (400), empty (400), >10 MB (413); sanitize `../` | All invalid uploads rejected; `../../etc/passwd` -> `passwd` | **PASS** | [pytest.log](test-results/pytest.log) |

---

## 5. Database Test Results

| Test ID | Test Case | Expected Result | Actual Result | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| `DB-01` | `SELECT 1` & schema inspection | Tables `users`, `documents`, `verification_logs` exist | All 3 tables verified via SQLAlchemy `inspect(engine)` | **PASS** | [pytest.log](test-results/pytest.log) |
| `DB-02` | Isolated CRUD + transaction rollback | Insert, update, rollback leaves zero test rows | `VerificationLog` rolled back cleanly without affecting project data | **PASS** | [pytest.log](test-results/pytest.log) |

---

## 6. Authentication and RBAC Results

| Test ID | Test Case | Expected Result | Actual Result | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| `AUTH-01` | Valid login (`ISSUER`, `VERIFIER`, `ADMIN`) | HTTP 200 + JWT + role claim | All 3 roles authenticated and verified via `/api/v1/auth/me` | **PASS** | [pytest.log](test-results/pytest.log) |
| `AUTH-02` | Invalid password / unknown email / missing body | HTTP 401 / 422 | Returned 401 and 422 respectively | **PASS** | [pytest.log](test-results/pytest.log) |
| `AUTH-03` | Missing, malformed, and expired JWT | HTTP 401 Unauthorized | All rejected with 401 | **PASS** | [pytest.log](test-results/pytest.log) |
| `AUTH-04` | RBAC enforcement | `VERIFIER` blocked on register/revoke (403); `ISSUER` blocked on revoke (403) | All unauthorized role actions returned HTTP 403 | **PASS** | [pytest.log](test-results/pytest.log) |

---

## 7. Document Registration & Off-Chain Storage Results

| Test ID | Test Case | Expected Result | Actual Result | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| `REG-01` | Live registration (`POST /api/v1/documents/register`) | HTTP 201, file saved off-chain, SHA-256 + `tx_id` committed to Fabric | `DOC-E2E-684C4663` registered (`tx_id=cb561d71112688be...`) | **PASS** | [e2e_api.log](test-results/e2e_api.log) |
| `REG-02` | Blockchain failure rollback | If `fabric-service` fails (503), off-chain file & DB row are rolled back | Off-chain file removed and DB row absent | **PASS** | [pytest.log](test-results/pytest.log) |

---

## 8. SHA-256 Verification Results

| Test ID | Test Case | Expected Result | Actual Result | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| `VER-01` | Verify unchanged registered file | `MATCH`, `valid: true` | Returned `MATCH`, `valid: true` | **PASS** | [e2e_api.log](test-results/e2e_api.log) |
| `VER-02` | Verify modified file | `MISMATCH`, `valid: false` | Returned `MISMATCH`, `valid: false` | **PASS** | [e2e_api.log](test-results/e2e_api.log) |
| `VER-03` | Verify revoked document | `REVOKED`, `valid: false` | Returned `REVOKED`, `valid: false` | **PASS** | [e2e_api.log](test-results/e2e_api.log) |

---

## 9. Hyperledger Fabric Results

- **Network Topology**: `OrdererOrg` (`orderer.example.com`), `Org1MSP` (`peer0.org1.example.com`, `ca_org1`), `Org2MSP` (`peer0.org2.example.com`, `ca_org2`) on channel `mychannel`.
- **Chaincode**: `docuchain` v1.0 (`DocuChainContract`), packaged, installed on both peers, approved by `Org1MSP` and `Org2MSP`, and committed on `mychannel`.

| Test ID | Test Case | Expected Result | Actual Result | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| `FAB-01` | Chaincode unit tests (mocked Fabric context) | All 8 contract scenarios + RBAC checks pass | `1/1` suite passed (`node --test`) | **PASS** | [chaincode_test.log](test-results/chaincode_test.log) |
| `FAB-02` | Live `registerDocument` & `getDocument` | Committed to ledger, metadata retrieved | `DOC-E2E-684C4663` committed & queried | **PASS** | [e2e_api.log](test-results/e2e_api.log) |
| `FAB-03` | Live `verifyDocument` (`MATCH` & `MISMATCH`) | `MATCH` / `MISMATCH` evaluated on peer | Both outcomes verified on live peer | **PASS** | [e2e_api.log](test-results/e2e_api.log) |
| `FAB-04` | Live `revokeDocument` & `getDocumentHistory` | `REVOKED` committed; history returns 2 transactions | History returned 2 ledger entries | **PASS** | [e2e_api.log](test-results/e2e_api.log) |

---

## 10. Fabric Service Results

Executed via `npm --prefix fabric-service test` ([fabric_service_test.log](test-results/fabric_service_test.log)):

| Test ID | Test Case | Expected Result | Actual Result | Status |
| --- | --- | --- | --- | --- |
| `FS-01` | `GET /health` live Gateway connectivity | `configured: true`, `connected: true` | Returned `200 OK` with `connected: true` | **PASS** |
| `FS-02` | `POST /api/fabric/documents` & `/verify` invalid body | HTTP `400 VALIDATION_ERROR` | Returned `400` | **PASS** |
| `FS-03` | `GET /api/fabric/documents/DOC-DOES-NOT-EXIST-999` | HTTP `404` | Returned `404` | **PASS** |

---

## 11. Frontend Test Results

- **Production Build & Typecheck**: `npm --prefix frontend run build` (`tsc -b && vite build`) succeeded in `6.77s` ([frontend_build.log](test-results/frontend_build.log)).
- All pages (`Login`, `Dashboard`, `RegisterDocument`, `VerifyDocument`, `DocumentHistory`) are wired to real FastAPI endpoints with no hardcoded mock data.

---

## 12. Browser and End-to-End Test Results (Playwright)

Executed `node tests/e2e_browser.spec.mjs` against live Vite (`5173`), FastAPI (`8000`), `fabric-service` (`4000`), PostgreSQL (`5433`), and Fabric 2.5.16 ([e2e_browser.log](test-results/e2e_browser.log)):

| Test ID | Stage | Status | Screenshot |
| --- | --- | --- | --- |
| `E2E-01` | Open app, verify `API: Online` & `Fabric: Connected` | **PASS** | [01_home_unauthenticated.png](test-results/screenshots/01_home_unauthenticated.png) |
| `E2E-02` | Login as `ISSUER` & load live Dashboard | **PASS** | [02_dashboard_issuer.png](test-results/screenshots/02_dashboard_issuer.png) |
| `E2E-03` | Register test document (`DOC-PW-MWZ8GPR4`) via UI | **PASS** | [03_register_success.png](test-results/screenshots/03_register_success.png) |
| `E2E-04` | Verify original document via UI -> `MATCH` | **PASS** | [04_verify_match.png](test-results/screenshots/04_verify_match.png) |
| `E2E-05` | Verify tampered document via UI -> `MISMATCH` | **PASS** | [05_verify_mismatch.png](test-results/screenshots/05_verify_mismatch.png) |
| `E2E-06` | Open ledger history & confirm `Revoke` hidden for `ISSUER` | **PASS** | [06_history_modal.png](test-results/screenshots/06_history_modal.png) |
| `E2E-07` | Login as `ADMIN` & revoke document via UI -> `REVOKED` | **PASS** | [07_admin_revoked.png](test-results/screenshots/07_admin_revoked.png) |
| `E2E-08` | Verify revoked document via UI -> `REVOKED` | **PASS** | [08_verify_revoked.png](test-results/screenshots/08_verify_revoked.png) |
| `E2E-09` | Logout redirects cleanly to Sign In | **PASS** | — |
| `E2E-10` | Zero browser console errors, page errors, or 5xx responses | **PASS** | — |

---

## 13. Cybersecurity Test Results

| Control | Test Result | Severity / Notes |
| --- | --- | --- |
| **SQL Injection** (`' OR '1'='1` on login) | **PASS** (rejected `401`) | Parameterized SQLAlchemy ORM queries |
| **CORS** (`http://localhost:5173` vs `http://evil.example.com`) | **PASS** | Only configured frontend origin receives `Access-Control-Allow-Origin` |
| **Path Traversal** (`../../etc/passwd`) | **PASS** | Sanitized + `Path.resolve()` containment check |
| **Unsafe / Oversized Upload** (`.exe`, empty, >10 MB) | **PASS** (`400` / `413`) | Extension allowlist & size cap enforced |
| **RBAC & JWT** | **PASS** (`401` / `403`) | Enforced on all protected endpoints and UI actions |
| **Dependency Vulnerabilities (Node.js)** | **PASS** (`0` found) | Verified via `npm audit --omit=dev` on `frontend` and `fabric-service` |
| **Dependency Vulnerabilities (Python)** | **FAIL** (`38` CVEs in 6 packages) | `pip-audit -r backend\requirements.txt` flagged `python-multipart` (0.0.20), `python-jose` (3.3.0), `python-dotenv` (1.0.1), `pytest` (8.3.4), `starlette` (0.41.3), `ecdsa` (0.19.2) ([pip_audit.log](test-results/pip_audit.log)) |
| **Fabric Gateway & Chaincode Auth** | **PASS (with limitation)** | FastAPI enforces JWT RBAC (`ISSUER`, `VERIFIER`, `ADMIN`); `DocuChainContract` enforces role/MSP checks; Gateway currently uses single `Org1MSP` Admin identity |

---

## 14. Code Quality and Dependency Results

| Check | Result | Evidence |
| --- | --- | --- |
| `pip check` (Backend Compatibility) | `No broken requirements found.` (Compatibility only; not a CVE scan) | — |
| `pip-audit` (Backend CVE Scan) | **FAIL** — Found `38` known vulnerabilities in 6 packages | [pip_audit.log](test-results/pip_audit.log) |
| `npm --prefix frontend run lint` | **PASS** (`eslint .` — 0 errors, 0 warnings after fixing 2 hook errors & 2 warnings) | [frontend_lint.log](test-results/frontend_lint.log) |
| `npm --prefix frontend run build` | `tsc -b && vite build` passed (`7.26s`) | [frontend_build.log](test-results/frontend_build.log) |
| `npm --prefix frontend audit --omit=dev` | `found 0 vulnerabilities` | [frontend_audit.log](test-results/frontend_audit.log) |
| `npm --prefix fabric-service audit --omit=dev` | `found 0 vulnerabilities` | [fabric_service_audit.log](test-results/fabric_service_audit.log) |

---

## 15. Bugs and Defects Identified

| Defect ID | Description | Severity | Root Cause | Fix Applied | Retest Result |
| --- | --- | --- | --- | --- | --- |
| `DEF-01` | Fabric `network.sh up` pulled `fabric-peer:3.1.5` & `fabric-ca:1.5.22` | High | `compose-test-net.yaml` & `compose-ca.yaml` used `:latest` | Pinned `:2.5.16` and `:1.5.17` in compose files & passed `-i 2.5.16 -cai 1.5.17` | **PASS** |
| `DEF-02` | `fabric-service/.env` pointed to previous CA keystore filename | Medium | `network.sh up -ca` regenerated Org1 Admin private key | Updated `FABRIC_KEY_PATH` in `fabric-service/.env` | **PASS** |
| `DEF-03` | ESLint failed with 2 `react-hooks/set-state-in-effect` errors & 2 warnings | Medium | Synchronous `setState` inside `useEffect` in `Dashboard.tsx` & `DocumentHistory.tsx` | Refactored to async effect functions with cleanup guards | **PASS** |
| `DEF-04` | `pip-audit` reported 38 CVEs across 6 Python packages (`python-multipart`, `python-jose`, `python-dotenv`, `pytest`, `starlette`, `ecdsa`) | High | Pinned older versions in `backend/requirements.txt` | **Open** — Upgrade `fastapi`/`starlette`, `python-multipart`, `python-dotenv`, `pytest`, and migrate `python-jose` to `PyJWT` | **FAIL (Open)** |

---

## 16. Remaining Issues

1. **Python Dependency Vulnerabilities (`DEF-04`)**: `pip-audit` identified 38 known CVEs in `python-multipart 0.0.20`, `python-jose 3.3.0`, `python-dotenv 1.0.1`, `pytest 8.3.4`, `starlette 0.41.3`, and `ecdsa 0.19.2` ([pip_audit.log](test-results/pip_audit.log)).
2. **Single Gateway Identity**: `fabric-service` uses a single `Org1MSP` Admin X.509 identity for Fabric Gateway calls while FastAPI enforces per-user RBAC (`ISSUER`, `VERIFIER`, `ADMIN`); production deployments should enroll per-role Fabric CA certificates (`role=ISSUER|VERIFIER|ADMIN`).

---

## 17. Final Acceptance Criteria

- [x] PostgreSQL 16 healthy and persistent (`docuchain-postgres`, port `5433`)
- [x] Hyperledger Fabric 2.5.16 two-org network (`mychannel`) running
- [x] `docuchain` JavaScript chaincode installed, approved, and committed on both orgs
- [x] `fabric-service` connected to live Fabric Gateway (`connected: true`)
- [x] FastAPI backend connected to PostgreSQL and `fabric-service`
- [x] React frontend connected to FastAPI with zero mock data
- [x] End-to-end registration, `MATCH`, `MISMATCH`, history, and `REVOKED` workflows verified in browser and API

---

## 18. Conclusion

Out of **42 executed test cases**, **41 passed** and **1 failed** (`pip-audit` Python dependency vulnerability scan, which flagged 38 CVEs in pinned `backend/requirements.txt` packages), yielding a **97.6% pass rate** (`0 blocked`, `0 not run`). All functional, integration, Hyperledger Fabric 2.5.16 ledger, ESLint, TypeScript/Vite build, and Playwright browser E2E tests passed. Upgrading the vulnerable Python packages (and migrating from `python-jose` to `PyJWT`) is recommended before production deployment.

---

## 19. Reproduction Instructions

1. **Start PostgreSQL:** `docker compose up -d postgres`
2. **Start Fabric & Deploy Chaincode (WSL2):**
   ```bash
   cd /home/pratyush/DocuChain/blockchain/fabric-samples/test-network
   ./network.sh up createChannel -c mychannel -ca -i 2.5.16 -cai 1.5.17
   ./network.sh deployCC -ccn docuchain -ccp ../../chaincode/docuchain -ccl javascript -c mychannel
   ```
3. **Start Fabric Service:** `cd fabric-service; npm start`
4. **Start FastAPI Backend:** `cd backend; .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000`
5. **Start Frontend:** `cd frontend; npm run dev`
6. **Run Automated Tests:**
   - `npm --prefix blockchain/chaincode/docuchain test`
   - `npm --prefix fabric-service test`
   - `cd backend; .\.venv\Scripts\python.exe -m pytest -v`
   - `backend\.venv\Scripts\python.exe tests\e2e_live_test.py`
   - `node tests\e2e_browser.spec.mjs`

---

## 20. Test Evidence

- Logs: [pytest.log](test-results/pytest.log), [chaincode_test.log](test-results/chaincode_test.log), [fabric_service_test.log](test-results/fabric_service_test.log), [frontend_lint.log](test-results/frontend_lint.log), [frontend_build.log](test-results/frontend_build.log), [frontend_audit.log](test-results/frontend_audit.log), [fabric_service_audit.log](test-results/fabric_service_audit.log), [pip_audit.log](test-results/pip_audit.log), [e2e_api.log](test-results/e2e_api.log), [e2e_browser.log](test-results/e2e_browser.log)
- Screenshots: `test-results/screenshots/01_home_unauthenticated.png` through `08_verify_revoked.png`
