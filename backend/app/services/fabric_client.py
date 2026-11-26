"""Placeholder client for the Node.js Hyperledger Fabric Gateway service.

Blockchain integration is intentionally not active in this initial setup phase.
"""

from typing import Any, Dict


class FabricIntegrationNotConfiguredError(RuntimeError):
    """Raised when a Fabric operation is attempted before network integration is enabled."""


class FabricGatewayClient:
    """Placeholder client representing future communication with fabric-service."""

    def __init__(self, base_url: str) -> None:
        self.base_url = base_url
        self.connected = False

    def get_status(self) -> Dict[str, Any]:
        return {
            "configured": False,
            "connected": False,
            "fabric_service_url": self.base_url,
            "message": "Hyperledger Fabric integration is not configured yet.",
        }

    def register_document(self, *args: Any, **kwargs: Any) -> None:
        raise FabricIntegrationNotConfiguredError(
            "Hyperledger Fabric integration is not configured yet."
        )

    def verify_document(self, *args: Any, **kwargs: Any) -> None:
        raise FabricIntegrationNotConfiguredError(
            "Hyperledger Fabric integration is not configured yet."
        )
