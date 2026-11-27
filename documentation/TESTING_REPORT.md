# DocuChain — Automated Testing Report

## 1. Unit Tests
- **Chaincode (`npm --prefix blockchain/chaincode/docuchain test`)**: **PASS** (1 suite, mocked Fabric stub/identity covering registration, retrieval, MATCH, MISMATCH, duplicate rejection, invalid hash rejection, unauthorized role rejection, ADMIN revocation, and history).
- **Backend (`backend/.venv/Scripts/python.exe -m pytest -v`)**: **PASS** (`4 passed` — health endpoints, SHA-256 chunked hashing, JWT login & RBAC enforcement, upload extension/size validation & filename sanitization).

## 2. Integration Tests
- **Fabric Service (`npm --prefix fabric-service test`)**: **PASS** (1 suite against **live** Hyperledger Fabric `mychannel` + `docuchain` verifying `connected: true`, request validation `400`, and missing document `404`).
- **Frontend Production Build (`npm --prefix frontend run build`)**: **PASS** (`tsc -b && vite build` succeeded with 0 errors).

## 3. Live End-to-End Test (`tests/e2e_live_test.py`)
Executed against live **Hyperledger Fabric 2.5.16**, **PostgreSQL 16**, **fabric-service (port 4000)**, and **FastAPI (port 8000)**:
- Health check (`fabric_connected=True`): **PASS**
- Issuer registration (`POST /api/v1/documents/register`): **PASS** (`201 Created`, Fabric `tx_id` returned)
- Unchanged file verification (`POST /api/v1/verify`): **PASS** (`MATCH`, `valid=True`)
- Tampered file verification (`POST /api/v1/verify`): **PASS** (`MISMATCH`, `valid=False`)
- Metadata lookup (`GET /api/v1/documents/{id}`): **PASS**
- Ledger history (`GET /api/v1/history/{id}`): **PASS**
- Unauthorized revoke by `VERIFIER`: **PASS** (`403 Forbidden`)
- Authorized revoke by `ADMIN`: **PASS** (`200 OK`, `status=REVOKED`)
- Post-revocation verification: **PASS** (`REVOKED`, `valid=False`)
