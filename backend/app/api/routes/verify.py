from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import get_current_user
from app.db.session import get_db
from app.models.models import User, VerificationLog
from app.schemas.schemas import VerifyResponse
from app.services.fabric_client import FabricGatewayClient, FabricServiceError
from app.services.hashing import compute_sha256_from_bytes
from app.services.storage import validate_and_read_upload

router = APIRouter(prefix="/verify", tags=["verification"])


@router.post("", response_model=VerifyResponse)
def verify_document(
    document_id: str = Form(..., min_length=2, max_length=128),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> VerifyResponse:
    """Hash uploaded document and verify against the Hyperledger Fabric ledger."""
    _safe_name, content, _mime = validate_and_read_upload(file)
    submitted_hash = compute_sha256_from_bytes(content)

    fabric_client = FabricGatewayClient(get_settings().fabric_service_url)
    try:
        fabric_res = fabric_client.verify_document(document_id.strip(), submitted_hash)
    except FabricServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc

    log_entry = VerificationLog(
        document_id=document_id.strip(),
        submitted_hash=submitted_hash,
        result=fabric_res.get("result", "MISMATCH"),
        verified_by=current_user.email,
        tx_id=fabric_res.get("txId"),
    )
    db.add(log_entry)
    db.commit()

    return VerifyResponse(
        document_id=fabric_res.get("documentId", document_id.strip()),
        submitted_hash=submitted_hash,
        result=fabric_res.get("result", "MISMATCH"),
        valid=bool(fabric_res.get("valid", False)),
        status=fabric_res.get("status", "UNKNOWN"),
        timestamp=fabric_res.get("timestamp", ""),
        tx_id=fabric_res.get("txId"),
        message=fabric_res.get("message"),
    )
