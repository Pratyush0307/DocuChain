# DocuChain — Architecture Overview

## 1. System Components
1. **React + TypeScript + Vite Frontend (`frontend/`)**:
   - Dark navy/cyan enterprise dashboard with JWT authentication (`useAuth`).
   - Connected to FastAPI via Axios (`src/services/api.ts`).
2. **FastAPI Backend (`backend/`)**:
   - SQLAlchemy 2.x + PostgreSQL 16 (`users`, `documents`, `verification_logs`).
   - Chunked SHA-256 hashing (`app/services/hashing.py`).
   - File upload validation (allowed extensions, 10 MB limit, filename sanitization, path traversal containment) and off-chain storage (`backend/uploads/`).
   - JWT authentication + RBAC (`ISSUER`, `VERIFIER`, `ADMIN`).
   - HTTP integration with `fabric-service` (`app/services/fabric_client.py`); rolls back off-chain file if Fabric commit fails.
3. **Node.js Fabric Gateway Service (`fabric-service/`)**:
   - Express server using `@hyperledger/fabric-gateway` and `@grpc/grpc-js` with TLS.
   - Live connectivity probe (`evaluateTransaction('getDocument', '__health_probe__')`).
4. **Hyperledger Fabric 2.5.16 Network (`blockchain/`)**:
   - `OrdererOrg` (`orderer.example.com`), `Org1MSP` (`peer0.org1.example.com`, `ca_org1`), `Org2MSP` (`peer0.org2.example.com`, `ca_org2`) on channel `mychannel`.
   - JavaScript chaincode `docuchain` (`DocuChainContract`) storing only SHA-256 fingerprints, metadata, status (`ACTIVE`/`REVOKED`), and immutable ledger history.
