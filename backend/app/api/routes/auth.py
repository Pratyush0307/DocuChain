from fastapi import APIRouter, HTTPException, status

router = APIRouter(prefix="/auth", tags=["authentication"])


@router.post("/login")
def login_placeholder() -> dict:
    """Placeholder endpoint for issuer JWT authentication."""
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="Authentication is not implemented yet in the initial setup phase.",
    )
