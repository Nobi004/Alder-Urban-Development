"""Application factory.

Run locally:  uvicorn app.main:app --reload --port 8000
All routes live under /api/v1 (the Next.js rewrite and nginx proxy both
forward that prefix verbatim, so URLs are identical everywhere).
"""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect

from .api.routes import (
    ai,
    auth,
    audit,
    careers,
    contact,
    content,
    legal,
    media,
    nav,
    news,
    stock,
    uploads,
    users,
    settings as settings_routes,
)
from .core.config import get_settings
from .db import models  # noqa: F401  — registers tables on Base.metadata
from .db.base import Base
from .db.session import engine, ensure_schema
from .ops.session import init_stock_db

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)


def _check_production_schema() -> None:
    """Refuse to start on a database from before a table was added.

    Sessions cannot be checked without `revoked_tokens`, so every signed-in
    request would fail later with an unexplained 500.
    """
    if not inspect(engine).has_table(models.RevokedToken.__tablename__):
        raise RuntimeError(
            "The database has no revoked_tokens table. Run once, from backend/: "
            "python -m app.db.bootstrap init"
        )


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    if settings.is_production:
        # Production schema is managed by bootstrap/migrations, never auto-run.
        _check_production_schema()
    else:
        logger.warning(
            "ENVIRONMENT is '%s': set ENVIRONMENT=production on a public server",
            settings.environment,
        )
        Base.metadata.create_all(bind=engine)
        ensure_schema()
        init_stock_db()
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    if settings.is_production and (problems := settings.production_problems()):
        raise RuntimeError(
            f"Refusing to start in production: {'; '.join(problems)}. "
            "Generate secrets with: openssl rand -base64 48"
        )
    app = FastAPI(
        title=settings.app_name,
        version="0.1.0",
        lifespan=lifespan,
        docs_url="/api/v1/docs" if settings.docs_enabled else None,
        redoc_url=None,
        openapi_url="/api/v1/openapi.json" if settings.docs_enabled else None,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(auth.router, prefix="/api/v1")
    app.include_router(settings_routes.router, prefix="/api/v1")
    app.include_router(audit.router, prefix="/api/v1")
    app.include_router(nav.router, prefix="/api/v1")
    app.include_router(content.router, prefix="/api/v1")
    app.include_router(uploads.router, prefix="/api/v1")
    app.include_router(media.router, prefix="/api/v1")
    app.include_router(users.router, prefix="/api/v1")
    app.include_router(news.router, prefix="/api/v1")
    app.include_router(careers.router, prefix="/api/v1")
    app.include_router(contact.router, prefix="/api/v1")
    app.include_router(legal.router, prefix="/api/v1")
    app.include_router(ai.router, prefix="/api/v1")
    app.include_router(stock.router, prefix="/api/v1")

    @app.get("/api/v1/health", tags=["health"])
    def health() -> dict[str, str]:
        return {"status": "ok"}

    return app


app = create_app()
