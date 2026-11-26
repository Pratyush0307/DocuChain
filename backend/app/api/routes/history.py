from fastapi import APIRouter, HTTPException, status

router = APIRouter(prefix="/history", tags=["history"])


@router.get("")
def get_history_placeholder() -> dict:
    """Placeholder endpoint for document audit and transaction history."""
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="Document audit history is not yet implemented.",
    )
