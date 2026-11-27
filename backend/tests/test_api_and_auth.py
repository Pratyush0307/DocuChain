import os
from fastapi.testclient import TestClient

from app.main import _seed_default_users, app
from app.services.storage import sanitize_filename

client = TestClient(app)


def _login(email: str) -> str:
    password = os.environ.get("DOCUCHAIN_DEV_SEED_PASSWORD", "DocuChain@2026")
    res = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


def test_auth_and_rbac_enforcement() -> None:
    _seed_default_users()

    bad = client.post("/api/v1/auth/login", json={"email": "issuer@docuchain.local", "password": "wrong"})
    assert bad.status_code == 401

    verifier_token = _login("verifier@docuchain.local")
    me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {verifier_token}"})
    assert me.status_code == 200
    assert me.json()["role"] == "VERIFIER"

    # VERIFIER cannot register documents
    reg_attempt = client.post(
        "/api/v1/documents/register",
        headers={"Authorization": f"Bearer {verifier_token}"},
        data={"title": "Test", "document_type": "TRANSCRIPT"},
        files={"file": ("test.txt", b"hello world", "text/plain")},
    )
    assert reg_attempt.status_code == 403

    # VERIFIER cannot revoke documents
    rev_attempt = client.post(
        "/api/v1/documents/DOC-ANY/revoke",
        headers={"Authorization": f"Bearer {verifier_token}"},
        json={"reason": "Unauthorized attempt"},
    )
    assert rev_attempt.status_code == 403


def test_upload_validation_and_sanitization() -> None:
    assert sanitize_filename("../../etc/passwd") == "passwd"
    assert sanitize_filename("my report (final).pdf") == "my_report__final_.pdf"

    issuer_token = _login("issuer@docuchain.local")

    # Reject disallowed extension
    bad_ext = client.post(
        "/api/v1/documents/register",
        headers={"Authorization": f"Bearer {issuer_token}"},
        data={"title": "Bad File", "document_type": "TRANSCRIPT"},
        files={"file": ("malware.exe", b"MZ...", "application/octet-stream")},
    )
    assert bad_ext.status_code == 400

    # Reject empty file
    empty_file = client.post(
        "/api/v1/documents/register",
        headers={"Authorization": f"Bearer {issuer_token}"},
        data={"title": "Empty File", "document_type": "TRANSCRIPT"},
        files={"file": ("empty.txt", b"", "text/plain")},
    )
    assert empty_file.status_code == 400
