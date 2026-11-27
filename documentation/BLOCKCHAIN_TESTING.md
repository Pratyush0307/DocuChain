# DocuChain Blockchain Testing Plan & Results

## 1. Test Scenarios

| # | Scenario | Expected Result | Mocked Unit Test (`node --test`) | Live Fabric Ledger (`mychannel`) |
| --- | --- | --- | --- | --- |
| 1 | Register `DOC-2026-001` (`ACADEMIC_CERTIFICATE`, valid SHA-256) | Committed, `ACTIVE`, returns `txId` | **Passed** | Pending Docker Desktop + network startup |
| 2 | Retrieve `DOC-2026-001` via `getDocument` | Metadata returned, hash matches | **Passed** | Pending |
| 3 | Verify unchanged document (`verifyDocument`) | `MATCH`, `valid: true` | **Passed** | Pending |
| 4 | Verify modified document (different SHA-256) | `MISMATCH`, `valid: false` | **Passed** | Pending |
| 5 | Duplicate registration of `DOC-2026-001` | Rejected (`Duplicate document`) | **Passed** | Pending |
| 6 | Invalid/malformed hash | Rejected (`64-character SHA-256`) | **Passed** | Pending |
| 7 | Revoke document (`revokeDocument`) & re-verify | Status `REVOKED`, hash preserved, verify returns `valid: false` | **Passed** | Pending |
| 8 | Query `getDocumentHistory` | Returns registration + revocation history | **Passed** | Pending |

---

## 2. Automated Unit Test Execution

Run locally without Docker:

```bash
npm --prefix blockchain/chaincode/docuchain test
```

Test file: [docuchain-contract.test.js](file:///d:/Study/4th%20year/BFWHF/DocuChain/blockchain/chaincode/docuchain/test/docuchain-contract.test.js)

---

## 3. Live Peer CLI Verification Commands (Run in WSL2 After Network Startup)

Set `Org1` peer environment variables in `blockchain/fabric-samples/test-network`, then execute:

```bash
# Test 1: Register
peer chaincode invoke -o localhost:7050 --ordererTLSHostnameOverride orderer.example.com --tls \
  --cafile "${PWD}/organizations/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem" \
  -C mychannel -n docuchain \
  --peerAddresses localhost:7051 --tlsRootCertFiles "${PWD}/organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt" \
  --peerAddresses localhost:9051 --tlsRootCertFiles "${PWD}/organizations/peerOrganizations/org2.example.com/peers/peer0.org2.example.com/tls/ca.crt" \
  -c '{"function":"registerDocument","Args":["DOC-2026-001","e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855","UNIV-REGISTRAR","ACADEMIC_CERTIFICATE"]}'

# Test 2: Query
peer chaincode query -C mychannel -n docuchain -c '{"function":"getDocument","Args":["DOC-2026-001"]}'

# Test 3: Verify MATCH
peer chaincode query -C mychannel -n docuchain -c '{"function":"verifyDocument","Args":["DOC-2026-001","e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"]}'

# Test 4: Verify MISMATCH
peer chaincode query -C mychannel -n docuchain -c '{"function":"verifyDocument","Args":["DOC-2026-001","ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff"]}'

# Test 8: History
peer chaincode query -C mychannel -n docuchain -c '{"function":"getDocumentHistory","Args":["DOC-2026-001"]}'
```
