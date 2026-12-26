"""Engine + session factory. One engine per process, sessions per request."""

from collections.abc import Iterator

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import Session, sessionmaker

from ..core.config import get_settings
from ..db.base import Base

_settings = get_settings()

# SQLite needs check_same_thread=False because FastAPI may touch the same
# connection from the event-loop thread pool. PostgreSQL ignores it.
_connect_args = (
    {"check_same_thread": False} if _settings.database_url.startswith("sqlite") else {}
)

engine = create_engine(
    _settings.database_url,
    connect_args=_connect_args,
    pool_pre_ping=True,
)

SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def ensure_schema() -> None:
    """Add any model columns missing from the live DB (dev-only safety net).

    `create_all` creates tables but never ALTERs existing ones, so a column
    added to a model after the DB was created (e.g. `ai_api_key_encrypted`
    on `site_settings`) causes 500s at runtime. Inspect each mapped table
    and ALTER TABLE ADD COLUMN for any column the model declares but the
    DB lacks. Idempotent — safe to run on every startup.
    """
    if _settings.database_url.startswith("sqlite") is False:
        return  # PostgreSQL schema is managed by bootstrap/migrations.

    inspector = inspect(engine)
    for table in Base.metadata.tables.values():
        table_name = table.name
        if table_name not in inspector.get_table_names():
            continue
        existing = {col["name"] for col in inspector.get_columns(table_name)}
        for column in table.columns:
            if column.name in existing:
                continue
            col_type = column.type.compile(engine.dialect)
            nullable = " NOT NULL" if not column.nullable else ""
            default = ""
            if column.server_default is not None:
                default = f" DEFAULT {column.server_default.arg}"
            sql = (
                f'ALTER TABLE "{table_name}" ADD COLUMN "{column.name}" '
                f"{col_type}{nullable}{default}"
            )
            with engine.begin() as conn:
                conn.execute(text(sql))


def get_db() -> Iterator[Session]:
    """FastAPI dependency: one session per request, rollback on failure."""
    session = SessionLocal()
    try:
        yield session
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()
