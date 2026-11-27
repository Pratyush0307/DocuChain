from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

_ENV_FILE = Path(__file__).resolve().parents[2] / ".env"


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env file."""

    app_name: str = "DocuChain API"
    app_version: str = "0.1.0"
    environment: str = "development"
    debug: bool = True

    frontend_url: str = "http://localhost:5173"
    database_url: str = (
        "postgresql+psycopg://docuchain_user:docuchain_dev_password@localhost:5432/docuchain"
    )

    jwt_secret_key: str = "dev_only_replace_in_env"
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = 60

    fabric_service_url: str = "http://localhost:4000"

    upload_dir: str = "uploads"
    max_upload_size_bytes: int = 10 * 1024 * 1024  # 10 MB

    model_config = SettingsConfigDict(
        env_file=str(_ENV_FILE),
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
