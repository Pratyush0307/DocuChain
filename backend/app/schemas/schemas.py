from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    email: str
    password: str


class UserOut(BaseModel):
    id: str
    email: str
    full_name: str
    role: str
    organization: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class DocumentOut(BaseModel):
    document_id: str
    title: str
    document_type: str
    document_hash: str
    original_filename: str
    file_size: int
    issuer_id: str
    status: str
    tx_id: str
    revocation_reason: str | None = None
    created_at: datetime
    revoked_at: datetime | None = None


class VerifyResponse(BaseModel):
    document_id: str
    submitted_hash: str
    result: str  # MATCH | MISMATCH | REVOKED
    valid: bool
    status: str
    timestamp: str
    tx_id: str | None = None
    message: str | None = None


class RevokeRequest(BaseModel):
    reason: str = Field(..., min_length=3, max_length=500)


class DocumentHistoryResponse(BaseModel):
    document_id: str
    history_supported: bool
    history: list[dict[str, Any]]


class ActivityItem(BaseModel):
    id: str
    action: str
    document_id: str
    document_title: str
    actor: str
    outcome: str
    timestamp: datetime


class DashboardStatsResponse(BaseModel):
    total_registered: int
    successful_verifications: int
    failed_verifications: int
    revoked_documents: int
    fabric_connected: bool
    fabric_message: str
    recent_activity: list[ActivityItem]
