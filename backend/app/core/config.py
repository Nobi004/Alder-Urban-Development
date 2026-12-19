"""Environment-driven configuration (pydantic-settings).

Reads `backend/.env` when present; every value can also come from the process
environment (docker/systemd/CI). See `.env.example` for documentation.
"""

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

DEV_JWT_SECRET = "dev-only-change-me"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Alder Admin API"
    environment: str = "development"  # development | production

    database_url: str = "sqlite:///./alder_dev.db"

    jwt_secret: str = DEV_JWT_SECRET
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 8

    cookie_name: str = "alder_session"
    cookie_secure: bool = False
    cookie_samesite: str = "lax"

    # Content publish webhook → Next.js. Empty string disables it.
    next_revalidate_url: str = ""
    revalidate_secret: str = ""

    cors_origins: str = "http://localhost:3000"
    docs_enabled: bool = True

    # --- media uploads (B2) ------------------------------------------------
    # Where uploaded files land. Empty = <repo>/public/media (resolved from
    # this file's location, not the cwd). Next.js serves public/ at /media/*,
    # so no static route is needed on either process.
    media_dir: str = ""
    max_upload_bytes: int = 10 * 1024 * 1024  # 10 MB

    @property
    def is_production(self) -> bool:
        return self.environment == "production"

    @property
    def media_path(self) -> Path:
        if self.media_dir:
            return Path(self.media_dir)
        # backend/app/core/config.py -> parents[3] is the repo root.
        return Path(__file__).resolve().parents[3] / "public" / "media"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def token_max_age(self) -> int:
        """Cookie max-age in seconds (mirrors the JWT expiry)."""
        return self.access_token_expire_minutes * 60


@lru_cache
def get_settings() -> Settings:
    return Settings()
