"""Environment-driven configuration (pydantic-settings).

Reads `backend/.env` when present; every value can also come from the process
environment (docker/systemd/CI). See `.env.example` for documentation.
"""

import ipaddress
import logging
import os
import secrets
import time
from functools import lru_cache
from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

logger = logging.getLogger(__name__)

ENVIRONMENTS = ("development", "test", "production")

# Any secret containing this text is a placeholder copied from an example file.
_PLACEHOLDER = "change-me"
_MIN_SECRET_BYTES = 32

# Where development keeps its generated secret (git-ignored by `.env*`).
_DEV_SECRET_FILE = Path(__file__).resolve().parents[2] / ".env.dev-jwt-secret"


def _is_placeholder(value: str) -> bool:
    return _PLACEHOLDER in value.lower()


def _dev_jwt_secret(path: Path) -> str:
    """A random secret for this checkout, created on first use.

    Kept in a file so `--reload` does not sign everyone out and several
    workers agree on it. O_EXCL makes one process the writer; the others read.
    """
    generated = secrets.token_urlsafe(48)
    try:
        try:
            fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        except FileExistsError:
            for _ in range(20):
                stored = path.read_text(encoding="utf-8").strip()
                if len(stored) >= _MIN_SECRET_BYTES:
                    return stored
                time.sleep(0.05)  # another process is still writing it
            logger.warning("%s is damaged: delete it to create a new one", path)
        else:
            with os.fdopen(fd, "w", encoding="utf-8") as handle:
                handle.write(generated)
            return generated
    except OSError as exc:
        logger.warning("Cannot store a development JWT secret in %s: %s", path, exc)
    logger.warning("Using a JWT secret for this process only: a restart signs everyone out")
    return generated


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        hide_input_in_errors=True,  # a bad value must not print secrets
    )

    app_name: str = "Alder Admin API"
    environment: str = "development"  # one of ENVIRONMENTS

    database_url: str = "sqlite:///./alder_dev.db"

    # Empty (or a placeholder) outside production: get_settings() generates one.
    jwt_secret: str = ""
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 8

    cookie_name: str = "alder_session"
    cookie_secure: bool = False
    cookie_samesite: str = "lax"

    # Reverse proxies whose X-Forwarded-For is believed: comma-separated
    # addresses or networks. Everyone else could write anything in it.
    trusted_proxies: str = "127.0.0.1,::1"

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

    @field_validator("environment")
    @classmethod
    def _known_environment(cls, value: str) -> str:
        """A misspelt value must not quietly run with development settings."""
        normalised = value.strip().lower()
        if normalised not in ENVIRONMENTS:
            raise ValueError(f"ENVIRONMENT must be one of: {', '.join(ENVIRONMENTS)}")
        return normalised

    @field_validator("trusted_proxies")
    @classmethod
    def _valid_proxies(cls, value: str) -> str:
        for item in filter(None, (part.strip() for part in value.split(","))):
            ipaddress.ip_network(item, strict=False)  # raises ValueError
        return value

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
    def trusted_proxy_networks(self) -> list[ipaddress.IPv4Network | ipaddress.IPv6Network]:
        return [
            ipaddress.ip_network(part.strip(), strict=False)
            for part in self.trusted_proxies.split(",")
            if part.strip()
        ]

    @property
    def token_max_age(self) -> int:
        """Cookie max-age in seconds (mirrors the JWT expiry)."""
        return self.access_token_expire_minutes * 60

    def production_problems(self) -> list[str]:
        """What makes this configuration unsafe in production. Names only."""
        problems = []
        if _is_placeholder(self.jwt_secret):
            problems.append("JWT_SECRET is still a placeholder")
        elif len(self.jwt_secret.strip().encode()) < _MIN_SECRET_BYTES:
            problems.append(f"JWT_SECRET is missing or shorter than {_MIN_SECRET_BYTES} characters")
        if not self.cookie_secure:
            problems.append("COOKIE_SECURE must be true")
        if _is_placeholder(self.revalidate_secret):
            problems.append("REVALIDATE_SECRET is still a placeholder")
        if _is_placeholder(self.database_url):
            problems.append("DATABASE_URL still has the placeholder password")
        return problems


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    # A published secret must never sign a session, whatever ENVIRONMENT says.
    # Production does not get a generated one: create_app() refuses to start.
    if not settings.is_production and (
        not settings.jwt_secret.strip() or _is_placeholder(settings.jwt_secret)
    ):
        settings.jwt_secret = _dev_jwt_secret(_DEV_SECRET_FILE)
    return settings
