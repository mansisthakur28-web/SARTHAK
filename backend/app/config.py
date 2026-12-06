import os
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    APP_NAME: str = "SCOPE-AICTE — Scope-Linked Compliance & Evidence Engine"
    SOFTWARE_VERSION: str = "1.0.0-mvp"
    DATA_MODE: str = "SYNTHETIC / SIMULATED DEMO"
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "sqlite:///./scope_aicte.db",
    )
    SECRET_KEY: str = os.getenv("SECRET_KEY", "scope-aicte-dev-secret-key-change-in-prod")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480
    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", "./storage/uploads")
    EXPORT_DIR: str = os.getenv("EXPORT_DIR", "./storage/exports")
    RETENTION_DAYS: int = 365

    class Config:
        env_file = ".env"


settings = Settings()
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
os.makedirs(settings.EXPORT_DIR, exist_ok=True)
