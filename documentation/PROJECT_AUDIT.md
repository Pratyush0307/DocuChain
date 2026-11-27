# DocuChain — Complete Repository Audit

**Audit Date:** 2026-11-27  
**Audited Paths:** `d:\Study\4th year\BFWHF\DocuChain` and `/home/pratyush/DocuChain` (WSL2 Ubuntu 24.04)

---

## Summary of Findings

| ID | Severity | Component | Finding | Proposed Fix |
| --- | --- | --- | --- | --- |
| AUD-01 | **Critical** | `blockchain/fabric-samples/` | `bin/` (v2.5.16), `builders/`, and `config/` exist in WSL2, but `test-network/` is missing. | Restore `test-network/` from `hyperledger/fabric-samples` branch `release-2.5` without overwriting existing binaries or images. |
| AUD-02 | **Critical** | `fabric-service/` | `documentController.js` returns `501 NOT_IMPLEMENTED` for all routes; missing `/history` and `/revoke` endpoints; `gatewayService.js` lacks `getDocument`, `getDocumentHistory`, `revokeDocument`, and live connectivity check. | Implement all 5 Fabric Gateway operations, routes, and real ledger connectivity check in `fabric-service/src/`. |
| AUD-03 | **Critical** | `backend/` | `app/models/`, `app/schemas/`, `app/db/` are empty; routes (`auth`, `documents`, `verify`, `history`) return `501`; `fabric_client.py` is a non-functional stub; no file upload validation or off-chain storage. | Implement SQLAlchemy 2.x models, PostgreSQL session/tables, JWT auth + RBAC (`ISSUER`, `VERIFIER`, `ADMIN`), file validation/sanitization, off-chain storage, and live `httpx` integration with `fabric-service`. |
| AUD-04 | **High** | `frontend/` | All pages (`Dashboard`, `RegisterDocument`, `VerifyDocument`, `DocumentHistory`, `Login`) use hardcoded `mockData.ts` instead of backend APIs; no revocation UI or auth token state. | Connect all pages to FastAPI endpoints, add JWT auth context, file upload/verify/revoke workflows, loading/error states, and real dashboard metrics. |
| AUD-05 | **High** | `.gitignore` | `blockchain/fabric-samples/` and `blockchain/install-fabric.sh` are not ignored, risking accidental commit of third-party binaries and generated crypto material. | Update `.gitignore` to exclude `blockchain/fabric-samples/`, `blockchain/install-fabric.sh`, and generated test-network artifacts while preserving `blockchain/chaincode/docuchain/`. |
| AUD-06 | **Medium** | `blockchain/chaincode/docuchain/` | `revokeDocument` allowed `ISSUER` in addition to `ADMIN`; unit tests cover happy paths but lack explicit unauthorized `VERIFIER` / non-admin revocation checks. | Enforce `ADMIN` role (or `Org1MSP` Admin identity when role attribute is absent) on `revokeDocument` and expand unit tests for RBAC rejection. |
| AUD-07 | **Low** | `backend/app/main.py` | Missing `backend/.env` and `fabric-service/.env` runtime files (only `.env.example` exists); `frontend` lacks lint/test script in `package.json`. | Create local `.env` files (gitignored) from `.env.example` and add TypeScript/lint/test checks. |
