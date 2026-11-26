from io import BytesIO
from fastapi.testclient import TestClient

from app.main import app
from app.services.hashing import compute_sha256_from_bytes, compute_sha256_from_stream

client = TestClient(app)


def test_health_endpoints() -> None:
    root_res = client.get("/")
    assert root_res.status_code == 200
    assert "name" in root_res.json()

    health_res = client.get("/health")
    assert health_res.status_code == 200
    assert health_res.json()["status"] == "ok"

    v1_res = client.get("/api/v1/health")
    assert v1_res.status_code == 200
    assert v1_res.json()["status"] == "ok"
    assert v1_res.json()["fabric_configured"] is False


def test_sha256_hashing() -> None:
    payload = b"DocuChain integrity test payload"
    expected = compute_sha256_from_bytes(payload)
    streamed = compute_sha256_from_stream(BytesIO(payload), chunk_size=8)
    assert streamed == expected
    assert len(streamed) == 64
