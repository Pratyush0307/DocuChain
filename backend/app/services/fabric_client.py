"""HTTP client for the Node.js Hyperledger Fabric Gateway service."""

from typing import Any

import httpx


class FabricServiceError(RuntimeError):
    """Raised when fabric-service returns an error or is unreachable."""

    def __init__(self, status_code: int, detail: str) -> None:
        super().__init__(detail)
        self.status_code = status_code
        self.detail = detail


class FabricGatewayClient:
    """Client communicating with fabric-service over HTTP."""

    def __init__(self, base_url: str, timeout: float = 20.0) -> None:
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout

    def _request(self, method: str, path: str, **kwargs: Any) -> dict[str, Any]:
        url = f"{self.base_url}{path}"
        try:
            with httpx.Client(timeout=self.timeout) as client:
                response = client.request(method, url, **kwargs)
        except httpx.RequestError as exc:
            raise FabricServiceError(503, f"Fabric service unreachable: {exc}") from exc

        try:
            payload = response.json()
        except ValueError:
            payload = {"message": response.text}

        if response.status_code >= 400:
            raise FabricServiceError(
                response.status_code,
                payload.get("message") or payload.get("detail") or "Fabric operation failed.",
            )
        return payload

    def get_status(self) -> dict[str, Any]:
        try:
            data = self._request("GET", "/health")
            return data.get("fabric", {"configured": False, "connected": False})
        except FabricServiceError as exc:
            return {
                "configured": False,
                "connected": False,
                "message": exc.detail,
            }

    def register_document(
        self, document_id: str, document_hash: str, issuer_id: str, document_type: str
    ) -> dict[str, Any]:
        return self._request(
            "POST",
            "/api/fabric/documents",
            json={
                "documentId": document_id,
                "documentHash": document_hash,
                "issuerId": issuer_id,
                "documentType": document_type,
            },
        )

    def verify_document(self, document_id: str, submitted_hash: str) -> dict[str, Any]:
        return self._request(
            "POST",
            "/api/fabric/verify",
            json={
                "documentId": document_id,
                "submittedHash": submitted_hash,
            },
        )

    def get_document(self, document_id: str) -> dict[str, Any]:
        return self._request("GET", f"/api/fabric/documents/{document_id}")

    def get_document_history(self, document_id: str) -> dict[str, Any]:
        return self._request("GET", f"/api/fabric/documents/{document_id}/history")

    def revoke_document(self, document_id: str, reason: str) -> dict[str, Any]:
        return self._request(
            "POST",
            f"/api/fabric/documents/{document_id}/revoke",
            json={"reason": reason},
        )
