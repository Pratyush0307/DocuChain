from datetime import timedelta
from io import BytesIO
import os
from pathlib import Path
import uuid

from fastapi.testclient import TestClient
from sqlalchemy import inspect, text

from app.core.security import create_access_token, hash_password, verify_password
from app.db.session import SessionLocal, engine
from app.main import _seed_default_users, app
from app.models.models import Document, User, VerificationLog
from app.services.fabric_client import FabricServiceError
from app.services.hashing import compute_sha256_from_bytes, compute_sha256_from_stream

client = TestClient(app)
DEV_PASSWORD = os.environ.get("DOCUCHAIN_DEV_SEED_PASSWORD", "DocuChain@2026")


def _get_token(email: str) -> str:
    res = client.post("/api/v1/auth/login", json={"email": email, "password": DEV_PASSWORD})
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


def test_db_connectivity_schema_and_isolated_crud() -> None:
    with engine.connect() as conn:
        assert conn.execute(text("SELECT 1")).scalar() == 1
        db_name, db_user = conn.execute(text("SELECT current_database(), current_user")).one()
        assert db_name == "docuchain"
        assert db_user == "docuchain_user"

    tables = set(inspect(engine).get_table_names())
    assert {"users", "documents", "verification_logs"}.issubset(tables)

    # Isolated CRUD + rollback test (never mutates real project data)
    db = SessionLocal()
    temp_id = f"QA-LOG-{uuid.uuid4().hex[:8]}"
    try:
        log = VerificationLog(
            id=temp_id,
            document_id="DOC-QA-ISOLATED",
            submitted_hash="0" * 64,
            result="MATCH",
            verified_by="qa@docuchain.local",
        )
        db.add(log)
        db.flush()
        fetched = db.query(VerificationLog).filter(VerificationLog.id == temp_id).first()
        assert fetched is not None
        fetched.result = "MISMATCH"
        db.flush()
        assert db.query(VerificationLog).filter(VerificationLog.id == temp_id).first().result == "MISMATCH"
        db.rollback()
        assert db.query(VerificationLog).filter(VerificationLog.id == temp_id).first() is None
    finally:
        db.close()


def test_auth_jwt_and_rbac_matrix() -> None:
    _seed_default_users()

    # Password hashing
    hashed = hash_password("Secret123!")
    assert verify_password("Secret123!", hashed) is True
    assert verify_password("WrongPass", hashed) is False

    # Invalid credentials & missing fields
    assert client.post("/api/v1/auth/login", json={"email": "nobody@docuchain.local", "password": DEV_PASSWORD}).status_code == 401
    assert client.post("/api/v1/auth/login", json={"email": "issuer@docuchain.local", "password": "wrong"}).status_code == 401
    assert client.post("/api/v1/auth/login", json={"email": "issuer@docuchain.local"}).status_code == 422

    # Missing, invalid, expired JWT
    assert client.get("/api/v1/auth/me").status_code == 401
    assert client.get("/api/v1/documents").status_code == 401
    assert client.get("/api/v1/auth/me", headers={"Authorization": "Bearer invalid.jwt.token"}).status_code == 401

    expired_token = create_access_token("issuer@docuchain.local", "ISSUER", expires_delta=timedelta(seconds=-5))
    assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {expired_token}"}).status_code == 401

    # Role checks
    issuer_tok = _get_token("issuer@docuchain.local")
    verifier_tok = _get_token("verifier@docuchain.local")
    admin_tok = _get_token("admin@docuchain.local")

    assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {issuer_tok}"}).json()["role"] == "ISSUER"
    assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {verifier_tok}"}).json()["role"] == "VERIFIER"
    assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {admin_tok}"}).json()["role"] == "ADMIN"

    # ISSUER cannot revoke
    assert client.post(
        "/api/v1/documents/DOC-NONEXISTENT/revoke",
        headers={"Authorization": f"Bearer {issuer_tok}"},
        json={"reason": "Not admin"},
    ).status_code == 403


def test_sha256_edge_cases() -> None:
    empty_hash = compute_sha256_from_bytes(b"")
    assert empty_hash == "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"

    pdf_bytes = b"%PDF-1.4\n%DocuChain binary test\n%%EOF"
    h1 = compute_sha256_from_bytes(pdf_bytes)
    h2 = compute_sha256_from_stream(BytesIO(pdf_bytes), chunk_size=7)
    assert h1 == h2

    modified = b"%PDF-1.4\n%DocuChain tampered test\n%%EOF"
    assert compute_sha256_from_bytes(modified) != h1

    # Large 2.5 MB payload
    large_payload = b"A" * (2 * 1024 * 1024 + 512 * 1024)
    assert compute_sha256_from_stream(BytesIO(large_payload)) == compute_sha256_from_bytes(large_payload)


def test_security_sqli_cors_oversized_and_fabric_rollback(monkeypatch) -> None:
    # SQL injection attempt on login
    sqli = client.post("/api/v1/auth/login", json={"email": "' OR '1'='1", "password": "' OR '1'='1"})
    assert sqli.status_code == 401

    # CORS check
    cors_ok = client.options(
        "/api/v1/health",
        headers={"Origin": "http://localhost:5173", "Access-Control-Request-Method": "GET"},
    )
    assert cors_ok.headers.get("access-control-allow-origin") == "http://localhost:5173"

    cors_bad = client.options(
        "/api/v1/health",
        headers={"Origin": "http://evil.example.com", "Access-Control-Request-Method": "GET"},
    )
    assert cors_bad.headers.get("access-control-allow-origin") is None

    issuer_tok = _get_token("issuer@docuchain.local")

    # Oversized (>10 MB) upload rejected with 413
    oversized = b"X" * (10 * 1024 * 1024 + 10)
    res_big = client.post(
        "/api/v1/documents/register",
        headers={"Authorization": f"Bearer {issuer_tok}"},
        data={"title": "Too Big", "document_type": "ACADEMIC_CERTIFICATE"},
        files={"file": ("big.pdf", oversized, "application/pdf")},
    )
    assert res_big.status_code == 413

    # Fabric failure rollback: file must not remain on disk and DB row must not be saved
    from app.api.routes import documents as doc_routes

    def _fail_register(*_args, **_kwargs):
        raise FabricServiceError(503, "Simulated Fabric outage")

    monkeypatch.setattr(doc_routes.FabricGatewayClient, "register_document", _fail_register)
    before_files = set(Path("uploads").glob("*")) if Path("uploads").exists() else set()
    doc_id = f"DOC-ROLLBACK-{uuid.uuid4().hex[:6]}"
    res_fail = client.post(
        "/api/v1/documents/register",
        headers={"Authorization": f"Bearer {issuer_tok}"},
        data={"document_id": doc_id, "title": "Rollback Test", "document_type": "ACADEMIC_CERTIFICATE"},
        files={"file": ("rollback.pdf", b"%PDF-1.4 test", "application/pdf")},
    )
    assert res_fail.status_code == 503
    after_files = set(Path("uploads").glob("*")) if Path("uploads").exists() else set()
    assert after_files == before_files
    db = SessionLocal()
    try:
        assert db.query(Document).filter(Document.document_id == doc_id).first() is None
    finally:
        db.close()
