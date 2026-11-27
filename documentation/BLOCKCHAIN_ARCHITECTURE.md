# DocuChain Blockchain Architecture

## 1. Network Topology

DocuChain uses a two-organization Hyperledger Fabric 2.5.16 network on channel `mychannel`:

- **Orderer Organization (`OrdererOrg`)**: Raft ordering service (`orderer.example.com`)
- **Organization 1 (`Org1MSP`)**: `peer0.org1.example.com` + `ca_org1` (Primary Issuer Organization)
- **Organization 2 (`Org2MSP`)**: `peer0.org2.example.com` + `ca_org2` (Partner / Verifier Organization)
- **Channel**: `mychannel`
- **Chaincode**: `docuchain` (`DocuChainContract`)

---

## 2. Data Separation Principle

- **On-Chain (Hyperledger Fabric)**: SHA-256 hex digest, `documentId`, `issuerId`, `issuerMsp`, `documentType`, deterministic transaction timestamp, `status` (`ACTIVE` / `REVOKED`), and immutable transaction history.
- **Off-Chain (PostgreSQL + File Storage)**: Original document binaries, user accounts, and UI/audit indexes.

---

## 3. Identity & Security Model

- All writes (`registerDocument`, `revokeDocument`) bind caller identity via `ctx.clientIdentity.getMSPID()` and `ctx.clientIdentity.getID()`.
- `fabric-service` connects via `@hyperledger/fabric-gateway` and `@grpc/grpc-js` using TLS root certificates, client X.509 certificates, and private keys supplied via environment variables (never hardcoded or committed to Git).
- Private keys and MSP credentials are never returned in HTTP responses or exposed to the React frontend.

---

## 4. Known Security Limitations (Current Phase)

- Default `test-network` identities (`Admin@org1`, `User1@org1`) do not carry custom `role` X.509 attributes; production deployments must enroll identities with explicit `role=ISSUER|VERIFIER|ADMIN` attributes via Fabric CA.
- Peer/Gateway TLS and MSP credentials are pending until the local Fabric network is started under Docker Desktop + WSL2.
