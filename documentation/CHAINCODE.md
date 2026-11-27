# DocuChain Smart Contract (`DocuChainContract`)

Location: [docuchain-contract.js](file:///d:/Study/4th%20year/BFWHF/DocuChain/blockchain/chaincode/docuchain/lib/docuchain-contract.js)  
Runtime: Node.js (`fabric-contract-api` v2.5.7)  
Chaincode Name: `docuchain`  
Contract Name: `DocuChainContract`

---

## 1. On-Chain Record Structure

Composite key: `doc:<documentId>` (via `ctx.stub.createCompositeKey('doc', [documentId])`).

```json
{
  "documentId": "DOC-2026-001",
  "documentHash": "64_character_lowercase_sha256_hex",
  "issuerId": "Org1MSP:UNIV-REGISTRAR",
  "issuerMsp": "Org1MSP",
  "issuerIdentity": "x509::...",
  "documentType": "ACADEMIC_CERTIFICATE",
  "timestamp": "2026-11-26T16:30:00.000Z",
  "status": "ACTIVE"
}
```

Original PDF or document files are **never** stored on-chain.

---

## 2. Implemented Contract Methods

| Method | Arguments | Behavior |
| --- | --- | --- |
| `registerDocument` | `documentId, documentHash, issuerId, documentType` | Validates inputs & 64-char SHA-256 hex, rejects duplicates, binds `issuerMsp`/`issuerIdentity`, uses `ctx.stub.getTxTimestamp()`, sets `status: ACTIVE`, emits `DocumentRegistered`. |
| `verifyDocument` | `documentId, submittedHash` | Reads record, rejects as valid if `REVOKED`, compares `submittedHash` to stored `documentHash`, returns `MATCH` or `MISMATCH` without modifying stored hash, emits `DocumentVerified`. |
| `getDocument` | `documentId` | Queries world state and returns metadata, or `{ found: false, documentId }` if absent. |
| `getDocumentHistory` | `documentId` | Queries `ctx.stub.getHistoryForKey` and returns `txId`, `timestamp`, `isDelete`, and `record` list; degrades gracefully if history queries are unsupported. |
| `revokeDocument` | `documentId, reason` | Requires `ISSUER` (same MSP) or `ADMIN`, updates `status` to `REVOKED` while preserving `documentHash` and history, emits `DocumentRevoked`. |

---

## 3. Authorization & Certificate Attributes

`DocuChainContract` inspects `ctx.clientIdentity.getAttributeValue('role')`:
- Expected roles: `ISSUER`, `VERIFIER`, `ADMIN`.
- When a `role` attribute is present in the X.509 certificate, it is strictly enforced.
- When using default `test-network` identities without custom `role` attributes, `Org1MSP` is permitted for issuance/revocation and `Org1MSP`/`Org2MSP` for verification and queries.

### Enrolling Identities with `role` Attributes (Fabric CA)

```bash
fabric-ca-client register --caname ca-org1 --id.name issuer1 --id.secret issuer1pw --id.type client --id.attrs 'role=ISSUER:ecert'
fabric-ca-client register --caname ca-org2 --id.name verifier1 --id.secret verifier1pw --id.type client --id.attrs 'role=VERIFIER:ecert'
```
