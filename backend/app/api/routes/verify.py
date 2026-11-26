from fastapi import APIRouter, HTTPException, status

router = APIRouter(prefix="/verify", tags=["verification"])


@router.post("")
def verify_document_placeholder() -> dict:
    """Placeholder endpoint for SHA-256 verification against Hyperledger Fabric."""
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="Blockchain document verification is not yet implemented.",
    )
