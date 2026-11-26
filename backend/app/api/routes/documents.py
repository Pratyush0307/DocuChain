from fastapi import APIRouter, File, HTTPException, UploadFile, status

from app.services.hashing import compute_sha256_from_stream

router = APIRouter(prefix="/documents", tags=["documents"])


@router.post("/hash-preview")
async def preview_document_hash(file: UploadFile = File(...)) -> dict:
    """Compute SHA-256 hash of an uploaded file without storing it on-chain."""
    digest = compute_sha256_from_stream(file.file)
    return {
        "filename": file.filename,
        "sha256": digest,
        "fabric_committed": False,
        "note": "Hash computed locally; blockchain registration is not yet wired.",
    }


@router.post("/register")
def register_document_placeholder() -> dict:
    """Placeholder endpoint for authorized document registration."""
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="Document registration with Hyperledger Fabric is not yet implemented.",
    )
