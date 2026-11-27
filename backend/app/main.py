from contextlib import asynccontextmanager
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import auth, documents, health, history, verify
from app.core.config import get_settings
from app.core.security import hash_password
from app.db.session import SessionLocal, init_db
from app.models.models import User

settings = get_settings()


def _seed_default_users() -> None:
    """Seed initial development accounts only when the users table is empty."""
    db = SessionLocal()
    try:
        if db.query(User).count() > 0:
            return
        dev_password = os.environ.get("DOCUCHAIN_DEV_SEED_PASSWORD", "DocuChain@2026")
        users = [
            User(
                email="issuer@docuchain.local",
                full_name="Org1 Authorized Issuer",
                hashed_password=hash_password(dev_password),
                role="ISSUER",
                organization="Org1MSP",
            ),
            User(
                email="verifier@docuchain.local",
                full_name="Org2 Document Verifier",
                hashed_password=hash_password(dev_password),
                role="VERIFIER",
                organization="Org2MSP",
            ),
            User(
                email="admin@docuchain.local",
                full_name="Org1 Ledger Administrator",
                hashed_password=hash_password(dev_password),
                role="ADMIN",
                organization="Org1MSP",
            ),
        ]
        db.add_all(users)
        db.commit()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    _seed_default_users()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="DocuChain Backend API — Blockchain-Based Document Integrity Verification System",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", tags=["root"])
def read_root() -> dict:
    """Basic API information."""
    return {
        "name": settings.app_name,
        "version": settings.app_version,
        "environment": settings.environment,
        "docs_url": "/docs",
        "health_url": "/health",
        "api_v1_health_url": "/api/v1/health",
    }


@app.get("/health", tags=["health"])
def root_health_check() -> dict:
    """Unversioned health check."""
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
    }


app.include_router(health.router, prefix="/api/v1")
app.include_router(auth.router, prefix="/api/v1")
app.include_router(documents.router, prefix="/api/v1")
app.include_router(verify.router, prefix="/api/v1")
app.include_router(history.router, prefix="/api/v1")
