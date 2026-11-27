"""Live end-to-end test against running FastAPI + fabric-service + Hyperledger Fabric + PostgreSQL."""

import os
import sys
import uuid
import httpx

BACKEND_URL = os.environ.get("DOCUCHAIN_BACKEND_URL", "http://127.0.0.1:8000/api/v1")
DEV_PASSWORD = os.environ.get("DOCUCHAIN_DEV_SEED_PASSWORD", "DocuChain@2026")


def login(client: httpx.Client, email: str) -> str:
    res = client.post(f"{BACKEND_URL}/auth/login", json={"email": email, "password": DEV_PASSWORD})
    assert res.status_code == 200, f"Login failed for {email}: {res.text}"
    return res.json()["access_token"]


def main() -> int:
    doc_id = f"DOC-E2E-{uuid.uuid4().hex[:8].upper()}"
    original_content = b"DocuChain Official Academic Credential E2E Test Payload"
    tampered_content = b"DocuChain TAMPERED Academic Credential E2E Test Payload"

    with httpx.Client(timeout=30.0) as client:
        # Health check
        health = client.get(f"{BACKEND_URL}/health")
        assert health.status_code == 200, health.text
        assert health.json()["fabric_connected"] is True, f"Fabric not connected: {health.json()}"
        print("[PASS] Backend + Fabric health check connected=True")

        issuer_token = login(client, "issuer@docuchain.local")
        verifier_token = login(client, "verifier@docuchain.local")
        admin_token = login(client, "admin@docuchain.local")

        # 1. Register document
        reg = client.post(
            f"{BACKEND_URL}/documents/register",
            headers={"Authorization": f"Bearer {issuer_token}"},
            data={
                "document_id": doc_id,
                "title": "E2E Test Certificate",
                "document_type": "ACADEMIC_CERTIFICATE",
            },
            files={"file": ("e2e_cert.txt", original_content, "text/plain")},
        )
        assert reg.status_code == 201, f"Register failed: {reg.text}"
        reg_data = reg.json()
        assert reg_data["status"] == "ACTIVE"
        assert reg_data["tx_id"]
        print(f"[PASS] 1. Registered {doc_id} on Fabric (tx_id={reg_data['tx_id'][:16]}...)")

        # 2. Verify unchanged document -> MATCH
        v_match = client.post(
            f"{BACKEND_URL}/verify",
            headers={"Authorization": f"Bearer {verifier_token}"},
            data={"document_id": doc_id},
            files={"file": ("e2e_cert.txt", original_content, "text/plain")},
        )
        assert v_match.status_code == 200, v_match.text
        assert v_match.json()["result"] == "MATCH"
        assert v_match.json()["valid"] is True
        print("[PASS] 2. Verified unchanged document -> MATCH")

        # 3. Verify modified document -> MISMATCH
        v_mismatch = client.post(
            f"{BACKEND_URL}/verify",
            headers={"Authorization": f"Bearer {verifier_token}"},
            data={"document_id": doc_id},
            files={"file": ("e2e_tampered.txt", tampered_content, "text/plain")},
        )
        assert v_mismatch.status_code == 200, v_mismatch.text
        assert v_mismatch.json()["result"] == "MISMATCH"
        assert v_mismatch.json()["valid"] is False
        print("[PASS] 3. Verified modified document -> MISMATCH")

        # 4. Retrieve metadata
        meta = client.get(
            f"{BACKEND_URL}/documents/{doc_id}",
            headers={"Authorization": f"Bearer {verifier_token}"},
        )
        assert meta.status_code == 200, meta.text
        assert meta.json()["document_hash"] == reg_data["document_hash"]
        print("[PASS] 4. Retrieved document metadata")

        # 5. Retrieve ledger history
        hist = client.get(
            f"{BACKEND_URL}/history/{doc_id}",
            headers={"Authorization": f"Bearer {verifier_token}"},
        )
        assert hist.status_code == 200, hist.text
        assert hist.json()["history_supported"] is True
        assert len(hist.json()["history"]) >= 1
        print(f"[PASS] 5. Retrieved Fabric history ({len(hist.json()['history'])} entry)")

        # 6. Unauthorized revoke (VERIFIER) -> 403
        unauth_rev = client.post(
            f"{BACKEND_URL}/documents/{doc_id}/revoke",
            headers={"Authorization": f"Bearer {verifier_token}"},
            json={"reason": "Unauthorized"},
        )
        assert unauth_rev.status_code == 403, unauth_rev.text
        print("[PASS] 6. Unauthorized revoke rejected (403)")

        # 7. Authorized ADMIN revoke -> 200 REVOKED
        rev = client.post(
            f"{BACKEND_URL}/documents/{doc_id}/revoke",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"reason": "E2E revocation test"},
        )
        assert rev.status_code == 200, rev.text
        assert rev.json()["status"] == "REVOKED"
        print("[PASS] 7. Admin revoked document on Fabric -> REVOKED")

        # 8. Re-verify revoked document -> REVOKED (valid=False)
        v_rev = client.post(
            f"{BACKEND_URL}/verify",
            headers={"Authorization": f"Bearer {verifier_token}"},
            data={"document_id": doc_id},
            files={"file": ("e2e_cert.txt", original_content, "text/plain")},
        )
        assert v_rev.status_code == 200, v_rev.text
        assert v_rev.json()["result"] == "REVOKED"
        assert v_rev.json()["valid"] is False
        print("[PASS] 8. Re-verification after revocation -> REVOKED (valid=False)")

        # Verify history now has 2 transactions (register + revoke)
        hist2 = client.get(
            f"{BACKEND_URL}/history/{doc_id}",
            headers={"Authorization": f"Bearer {verifier_token}"},
        )
        assert hist2.status_code == 200
        assert len(hist2.json()["history"]) >= 2
        print(f"[PASS] 9. Post-revocation Fabric history ({len(hist2.json()['history'])} entries)")

    return 0


if __name__ == "__main__":
    sys.exit(main())
