from datetime import datetime, timezone
import os
from pathlib import Path
import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import get_current_user, require_roles
from app.db.session import get_db
from app.models.models import Document, User
from app.schemas.schemas import DocumentOut, RevokeRequest
from app.services.fabric_client import FabricGatewayClient, FabricServiceError
from app.services.hashing import compute_sha256_from_bytes, compute_sha256_from_stream
from app.services.storage import save_offchain_file, validate_and_read_upload

router = APIRouter(prefix="/documents", tags=["documents"])


def _get_fabric_client() -> FabricGatewayClient:
    return FabricGatewayClient(get_settings().fabric_service_url)


@router.post("/hash-preview")
async def preview_document_hash(file: UploadFile = File(...)) -> dict:
    """Compute SHA-256 hash of an uploaded file without storing it."""
    digest = compute_sha256_from_stream(file.file)
    return {
        "filename": file.filename,
        "sha256": digest,
        "fabric_committed": False,
    }


@router.post("/register", response_model=DocumentOut, status_code=status.HTTP_201_CREATED)
def register_document(
    title: str = Form(..., min_length=2, max_length=255),
    document_type: str = Form(..., min_length=2, max_length=128),
    document_id: str | None = Form(None),
    file: UploadFile = File(...),
    current_user: User = Depends(require_roles("ISSUER", "ADMIN")),
    db: Session = Depends(get_db),
) -> DocumentOut:
    """Validate upload, compute SHA-256, commit to Fabric, and persist off-chain metadata."""
    clean_doc_id = (document_id or f"DOC-{datetime.now(timezone.utc).strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}").strip()

    existing = db.query(Document).filter(Document.document_id == clean_doc_id).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Document '{clean_doc_id}' is already registered.",
        )

    safe_filename, content, mime_type = validate_and_read_upload(file)
    digest = compute_sha256_from_bytes(content)
    storage_path = save_offchain_file(clean_doc_id, safe_filename, content)

    fabric_client = _get_fabric_client()
    try:
        fabric_res = fabric_client.register_document(
            document_id=clean_doc_id,
            document_hash=digest,
            issuer_id=current_user.email,
            document_type=document_type.strip(),
        )
    except FabricServiceError as exc:
        # Roll back off-chain file if blockchain registration failed
        if Path(storage_path).exists():
            os.remove(storage_path)
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc

    doc = Document(
        document_id=clean_doc_id,
        title=title.strip(),
        document_type=document_type.strip(),
        document_hash=digest,
        original_filename=safe_filename,
        storage_path=storage_path,
        file_size=len(content),
        mime_type=mime_type,
        issuer_id=current_user.email,
        status=fabric_res.get("status", "ACTIVE"),
        tx_id=fabric_res.get("txId", ""),
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    return DocumentOut(
        document_id=doc.document_id,
        title=doc.title,
        document_type=doc.document_type,
        document_hash=doc.document_hash,
        original_filename=doc.original_filename,
        file_size=doc.file_size,
        issuer_id=doc.issuer_id,
        status=doc.status,
        tx_id=doc.tx_id,
        revocation_reason=doc.revocation_reason,
        created_at=doc.created_at,
        revoked_at=doc.revoked_at,
    )


@router.get("", response_model=list[DocumentOut])
def list_documents(
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[DocumentOut]:
    """List registered documents from PostgreSQL."""
    docs = db.query(Document).order_by(Document.created_at.desc()).all()
    return [
        DocumentOut(
            document_id=d.document_id,
            title=d.title,
            document_type=d.document_type,
            document_hash=d.document_hash,
            original_filename=d.original_filename,
            file_size=d.file_size,
            issuer_id=d.issuer_id,
            status=d.status,
            tx_id=d.tx_id,
            revocation_reason=d.revocation_reason,
            created_at=d.created_at,
            revoked_at=d.revoked_at,
        )
        for d in docs
    ]


@router.get("/{document_id}", response_model=DocumentOut)
def get_document(
    document_id: str,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DocumentOut:
    """Retrieve document metadata from PostgreSQL and verify presence on Fabric."""
    doc = db.query(Document).filter(Document.document_id == document_id).first()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")

    return DocumentOut(
        document_id=doc.document_id,
        title=doc.title,
        document_type=doc.document_type,
        document_hash=doc.document_hash,
        original_filename=doc.original_filename,
        file_size=doc.file_size,
        issuer_id=doc.issuer_id,
        status=doc.status,
        tx_id=doc.tx_id,
        revocation_reason=doc.revocation_reason,
        created_at=doc.created_at,
        revoked_at=doc.revoked_at,
    )


@router.post("/{document_id}/revoke", response_model=DocumentOut)
def revoke_document(
    document_id: str,
    payload: RevokeRequest,
    _current_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
) -> DocumentOut:
    """Revoke an active document on Hyperledger Fabric and update PostgreSQL."""
    doc = db.query(Document).filter(Document.document_id == document_id).first()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")

    fabric_client = _get_fabric_client()
    try:
        fabric_res = fabric_client.revoke_document(document_id, payload.reason.strip())
    except FabricServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc

    doc.status = fabric_res.get("status", "REVOKED")
    doc.revocation_reason = payload.reason.strip()
    doc.revoked_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(doc)

    return DocumentOut(
        document_id=doc.document_id,
        title=doc.title,
        document_type=doc.document_type,
        document_hash=doc.document_hash,
        original_filename=doc.original_filename,
        file_size=doc.file_size,
        issuer_id=doc.issuer_id,
        status=doc.status,
        tx_id=doc.tx_id,
        revocation_reason=doc.revocation_reason,
        created_at=doc.created_at,
        revoked_at=doc.revoked_at,
    )
