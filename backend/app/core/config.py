"""Application configuration loaded from environment variables."""
from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR.parent / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "GIG CONNECT"
    APP_ENV: str = "development"
    DEBUG: bool = True
    SECRET_KEY: str = "gig-connect-dev-secret-key-change-in-production-0123456789abcdef"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 720

    DATABASE_URL: str = f"sqlite:///{(BASE_DIR / 'gig_connect.db').as_posix()}"

    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000"

    UPLOAD_DIR: str = str(BASE_DIR / "uploads")
    MAX_UPLOAD_SIZE_MB: int = 5
    ALLOWED_IMAGE_TYPES: List[str] = ["image/jpeg", "image/png", "image/webp"]
    ALLOWED_DOC_TYPES: List[str] = ["application/pdf", "image/jpeg", "image/png", "image/webp"]

    # Optional external integrations
    STORAGE_PROVIDER: str = "local"  # local | s3
    S3_BUCKET: str = ""
    S3_REGION: str = "ap-south-1"
    S3_ENDPOINT_URL: str = ""
    S3_ACCESS_KEY_ID: str = ""
    S3_SECRET_ACCESS_KEY: str = ""
    S3_PUBLIC_BASE_URL: str = ""

    SMS_PROVIDER: str = "none"  # none | msg91 | twilio
    SMS_API_KEY: str = ""
    SMS_SENDER_ID: str = "GIGCON"
    TWILIO_ACCOUNT_SID: str = ""
    TWILIO_FROM_NUMBER: str = ""

    RAZORPAY_KEY_ID: str = ""
    RAZORPAY_KEY_SECRET: str = ""
    RAZORPAY_WEBHOOK_SECRET: str = ""

    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-2.0-flash"

    TRANSLATION_PROVIDER: str = "local"
    TRANSLATION_API_KEY: str = ""
    SPEECH_PROVIDER: str = "browser"
    SPEECH_API_KEY: str = ""

    # Configurable matching engine weights
    MATCH_WEIGHT_SKILL: float = 0.30
    MATCH_WEIGHT_DISTANCE: float = 0.20
    MATCH_WEIGHT_AVAILABILITY: float = 0.20
    MATCH_WEIGHT_EXPERIENCE: float = 0.10
    MATCH_WEIGHT_RATING: float = 0.10
    MATCH_WEIGHT_WORKLOAD: float = 0.10

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def is_sqlite(self) -> bool:
        return self.DATABASE_URL.startswith("sqlite")


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
