import os
from pathlib import Path
import re
import uuid

from fastapi import HTTPException, UploadFile, status

from app.core.config import get_settings

ALLOWED_EXTENSIONS = {".pdf", ".txt", ".png", ".jpg", ".jpeg", ".doc", ".docx"}
SAFE_FILENAME_RE = re.compile(r"[^A-Za-z0-9._-]")


def sanitize_filename(filename: str | None) -> str:
    base = os.path.basename(filename or "document.bin")
    cleaned = SAFE_FILENAME_RE.sub("_", base).strip("._")
    return cleaned or "document.bin"


def validate_and_read_upload(file: UploadFile) -> tuple[str, bytes, str]:
    """Validate upload extension and size, sanitize filename, and return (safe_name, content, mime)."""
    settings = get_settings()
    safe_name = sanitize_filename(file.filename)
    ext = Path(safe_name).suffix.lower()

    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type '{ext}'. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}.",
        )

    content = file.file.read(settings.max_upload_size_bytes + 1)
    if len(content) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )
    if len(content) > settings.max_upload_size_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds maximum allowed size of {settings.max_upload_size_bytes // (1024 * 1024)} MB.",
        )

    mime_type = file.content_type or "application/octet-stream"
    return safe_name, content, mime_type


def save_offchain_file(document_id: str, safe_filename: str, content: bytes) -> str:
    """Persist uploaded document securely off-chain with path traversal protection."""
    settings = get_settings()
    upload_root = Path(settings.upload_dir).resolve()
    upload_root.mkdir(parents=True, exist_ok=True)

    safe_doc_id = SAFE_FILENAME_RE.sub("_", document_id)
    target_name = f"{safe_doc_id}_{uuid.uuid4().hex[:8]}_{safe_filename}"
    target_path = (upload_root / target_name).resolve()

    if upload_root not in target_path.parents:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid storage path.",
        )

    target_path.write_bytes(content)
    return str(target_path)
