"""Shared fixtures: in-memory SQLite, seeded users, logged-in TestClient.

Environment is pinned BEFORE any app import — `get_settings()` is an
lru_cache, so the first read must already see these values.
"""

import os
import tempfile
from functools import partial

os.environ["DATABASE_URL"] = "sqlite://"
os.environ["JWT_SECRET"] = "test-secret"
os.environ["ENVIRONMENT"] = "test"
os.environ["COOKIE_SECURE"] = "false"
os.environ["NEXT_REVALIDATE_URL"] = ""  # webhook off during tests
os.environ["REVALIDATE_SECRET"] = ""
# Uploads write here during tests — a session-scoped temp dir, never the
# repo's public/media.
os.environ["MEDIA_DIR"] = tempfile.mkdtemp(prefix="alder-test-media-")

import bcrypt

# Every test seeds four users. At the real cost that hashing takes minutes, so
# tests use the cheapest one. Before the app import too: it hashes on import.
bcrypt.gensalt = partial(bcrypt.gensalt, rounds=4)

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.security import hash_password
from app.db.base import Base
from app.db.models import User, UserScope
from app.db.session import get_db
from app.main import create_app

PASSWORD = "correct-horse-battery"

# email → (name, role, [(entity_type, sector, flags)])
SEED_USERS = {
    "super@alder.dev": ("Super Admin", "super_admin", []),
    "editor@alder.dev": (
        "Ed Itor",
        "editor",
        [
            ("site_settings", "", {"can_edit": True}),
            ("nav", "", {"can_edit": True}),
            ("content_blocks", "", {"can_edit": True}),
            ("media", "", {"can_edit": True, "can_view": True, "can_delete": True}),
            ("news", "", {"can_edit": True, "can_publish": True}),
            ("careers", "", {"can_edit": True, "can_publish": True}),
            ("contact", "", {"can_edit": True}),
            ("legal", "", {"can_edit": True}),
        ],
    ),
    "stranger@alder.dev": ("No Grants", "editor", []),
    "viewer@alder.dev": ("Vee Wower", "viewer", [("site_settings", "", {"can_view": True})]),
}


@pytest.fixture()
def session_factory():
    """Fresh schema + seeded users per test, torn down afterwards."""
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

    with factory() as db:
        for email, (name, role, scopes) in SEED_USERS.items():
            user = User(
                email=email,
                name=name,
                role=role,
                password_hash=hash_password(PASSWORD),
                is_active=True,
            )
            db.add(user)
            for entity_type, sector, flags in scopes:
                db.add(
                    UserScope(
                        user=user,
                        entity_type=entity_type,
                        sector=sector,
                        can_view=flags.get("can_view", True),
                        can_edit=flags.get("can_edit", False),
                        can_publish=flags.get("can_publish", False),
                        can_delete=flags.get("can_delete", False),
                    )
                )
        db.commit()

    yield factory

    Base.metadata.drop_all(engine)
    engine.dispose()


@pytest.fixture()
def client(session_factory):
    app = create_app()

    def override_get_db():
        db = session_factory()
        try:
            yield db
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def login(client: TestClient, email: str, password: str = PASSWORD) -> dict:
    resp = client.post(
        "/api/v1/auth/login", json={"email": email, "password": password}
    )
    assert resp.status_code == 200, resp.text
    return resp.json()


def audit_entries(client: TestClient, **params) -> list[dict]:
    resp = client.get("/api/v1/audit", params=params)
    assert resp.status_code == 200, resp.text
    return resp.json()["items"]
