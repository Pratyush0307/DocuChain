from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import get_current_user
from app.db.session import get_db
from app.models.models import Document, User, VerificationLog
from app.schemas.schemas import ActivityItem, DashboardStatsResponse, DocumentHistoryResponse
from app.services.fabric_client import FabricGatewayClient, FabricServiceError

router = APIRouter(prefix="/history", tags=["history"])


@router.get("/dashboard", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DashboardStatsResponse:
    """Return real database counts, recent activity, and live Fabric connectivity status."""
    total_registered = db.query(Document).count()
    revoked_documents = db.query(Document).filter(Document.status == "REVOKED").count()
    successful_verifications = (
        db.query(VerificationLog).filter(VerificationLog.result == "MATCH").count()
    )
    failed_verifications = (
        db.query(VerificationLog).filter(VerificationLog.result != "MATCH").count()
    )

    recent_docs = db.query(Document).order_by(Document.created_at.desc()).limit(5).all()
    recent_logs = db.query(VerificationLog).order_by(VerificationLog.created_at.desc()).limit(5).all()

    doc_titles = {d.document_id: d.title for d in db.query(Document).all()}

    activity: list[ActivityItem] = []
    for d in recent_docs:
        activity.append(
            ActivityItem(
                id=f"reg-{d.id}",
                action="REGISTER",
                document_id=d.document_id,
                document_title=d.title,
                actor=d.issuer_id,
                outcome=d.status,
                timestamp=d.created_at,
            )
        )
    for log in recent_logs:
        activity.append(
            ActivityItem(
                id=f"ver-{log.id}",
                action="VERIFY",
                document_id=log.document_id,
                document_title=doc_titles.get(log.document_id, log.document_id),
                actor=log.verified_by,
                outcome=log.result,
                timestamp=log.created_at,
            )
        )

    activity.sort(key=lambda item: item.timestamp, reverse=True)

    fabric_status = FabricGatewayClient(get_settings().fabric_service_url).get_status()
    return DashboardStatsResponse(
        total_registered=total_registered,
        successful_verifications=successful_verifications,
        failed_verifications=failed_verifications,
        revoked_documents=revoked_documents,
        fabric_connected=bool(fabric_status.get("connected", False)),
        fabric_message=fabric_status.get("message", "Unknown"),
        recent_activity=activity[:10],
    )


@router.get("/{document_id}", response_model=DocumentHistoryResponse)
def get_document_history(
    document_id: str,
    _current_user: User = Depends(get_current_user),
) -> DocumentHistoryResponse:
    """Query immutable ledger transaction history for a document from Fabric."""
    fabric_client = FabricGatewayClient(get_settings().fabric_service_url)
    try:
        res = fabric_client.get_document_history(document_id)
    except FabricServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc

    return DocumentHistoryResponse(
        document_id=res.get("documentId", document_id),
        history_supported=bool(res.get("historySupported", False)),
        history=res.get("history", []),
    )
