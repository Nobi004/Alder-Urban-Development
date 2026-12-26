"""Session factory for the alder_ops database (stock management)."""

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from ..core.config import get_settings
from ..db.base import Base

_settings = get_settings()

# Separate SQLite database for stock management
_stock_db_url = _settings.database_url.replace(
    "alder_dev.db", "alder_ops.db"
) if _settings.database_url.startswith("sqlite") else _settings.database_url

connect_args = (
    {"check_same_thread": False} if _stock_db_url.startswith("sqlite") else {}
)

stock_engine = create_engine(
    _stock_db_url,
    connect_args=connect_args,
    pool_pre_ping=True,
)

StockSessionLocal = sessionmaker(bind=stock_engine, autoflush=False, expire_on_commit=False)


def get_stock_db() -> Session:
    """FastAPI dependency: one stock DB session per request."""
    session = StockSessionLocal()
    try:
        yield session
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()


def init_stock_db():
    """Create stock tables."""
    from .models import StockItem, StockLocation, StockMovement, StockAdjustment
    Base.metadata.create_all(bind=stock_engine)
