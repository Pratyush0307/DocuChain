from fastapi import APIRouter

from app.core.config import get_settings
from app.services.fabric_client import FabricGatewayClient

router = APIRouter(tags=["health"])


@router.get("/health")
def health_check() -> dict:
    """Versioned health check endpoint reporting real Fabric connectivity."""
    settings = get_settings()
    fabric_status = FabricGatewayClient(settings.fabric_service_url).get_status()
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
        "fabric_configured": bool(fabric_status.get("configured", False)),
        "fabric_connected": bool(fabric_status.get("connected", False)),
    }
