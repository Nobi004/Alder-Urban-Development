"""Startup configuration: environments, secrets, and the schema check."""

import os
import re
import subprocess
import sys
from pathlib import Path

import pytest
from pydantic import ValidationError
from sqlalchemy import create_engine

from app import main
from app.core import config
from app.core.config import Settings
from app.db.base import Base

REPO = Path(__file__).resolve().parents[2]
GOOD_SECRET = "0123456789abcdef0123456789abcdef"
PRODUCTION = {
    "environment": "production",
    "jwt_secret": GOOD_SECRET,
    "cookie_secure": True,
}


def _settings(**values) -> Settings:
    return Settings(_env_file=None, **values)


def _env_production() -> dict[str, str]:
    text = (REPO / "deploy" / "env.production").read_text(encoding="utf-8")
    return dict(re.findall(r"^([A-Z_0-9]+)=(.*)$", text, re.M))


@pytest.mark.parametrize("value", ["prod", "Prodution", "staging", "", " "])
def test_unknown_environment_is_refused(value):
    with pytest.raises(ValidationError, match="ENVIRONMENT must be one of"):
        _settings(environment=value)


@pytest.mark.parametrize("value", ["production", "Production", " PRODUCTION "])
def test_production_is_recognised_in_any_case(value):
    assert _settings(environment=value).is_production


def test_validation_errors_do_not_print_values():
    with pytest.raises(ValidationError) as caught:
        _settings(environment="oops", jwt_secret=GOOD_SECRET)
    assert GOOD_SECRET not in str(caught.value)


@pytest.mark.parametrize(
    "bad, message",
    [
        ({"jwt_secret": ""}, "JWT_SECRET"),
        ({"jwt_secret": "x" * 31}, "JWT_SECRET"),
        ({"jwt_secret": "dev-only-change-me"}, "JWT_SECRET"),
        ({"jwt_secret": _env_production()["JWT_SECRET"]}, "JWT_SECRET"),
        ({"cookie_secure": False}, "COOKIE_SECURE"),
        ({"revalidate_secret": _env_production()["REVALIDATE_SECRET"]}, "REVALIDATE_SECRET"),
        ({"database_url": _env_production()["DATABASE_URL"]}, "DATABASE_URL"),
    ],
)
def test_production_refuses_to_start_with_unsafe_values(monkeypatch, bad, message):
    settings = _settings(**{**PRODUCTION, **bad})
    monkeypatch.setattr(main, "get_settings", lambda: settings)
    with pytest.raises(RuntimeError, match=message) as caught:
        main.create_app()
    for value in bad.values():
        if isinstance(value, str) and value:
            assert value not in str(caught.value)


def test_production_starts_with_real_values(monkeypatch):
    settings = _settings(**PRODUCTION)
    monkeypatch.setattr(main, "get_settings", lambda: settings)
    assert main.create_app()


def test_the_env_template_is_complete_and_refused():
    values = _env_production()
    assert values["ENVIRONMENT"] == "production"
    assert values["DEMO_CONTENT"] == "false"
    assert values["NEXT_REVALIDATE_URL"].endswith("/api/revalidate")
    assert values["TRUSTED_PROXIES"] == "127.0.0.1,::1"
    assert values["COOKIE_SECURE"] == "true"


# ------------------------------------------------------- development secret


@pytest.fixture()
def fresh_settings(monkeypatch, tmp_path):
    """get_settings() as a new process would run it, with its own secret file."""
    monkeypatch.setattr(config, "_DEV_SECRET_FILE", tmp_path / ".env.dev-jwt-secret")
    monkeypatch.chdir(tmp_path)  # no .env here
    monkeypatch.delenv("ENVIRONMENT")
    monkeypatch.delenv("JWT_SECRET")
    return config.get_settings.__wrapped__


def test_a_forgotten_environment_gets_a_random_persisted_secret(fresh_settings, tmp_path):
    first = fresh_settings()
    assert first.environment == "development"
    assert len(first.jwt_secret) >= 32
    assert "change-me" not in first.jwt_secret
    # A reload and a second worker get the same one; another checkout does not.
    assert fresh_settings().jwt_secret == first.jwt_secret
    (tmp_path / ".env.dev-jwt-secret").unlink()
    assert fresh_settings().jwt_secret != first.jwt_secret


@pytest.mark.parametrize("placeholder", ["dev-only-change-me", _env_production()["JWT_SECRET"]])
def test_placeholder_secrets_are_replaced_outside_production(
    fresh_settings, monkeypatch, placeholder
):
    monkeypatch.setenv("JWT_SECRET", placeholder)
    assert fresh_settings().jwt_secret != placeholder


def test_an_unwritable_folder_still_gets_a_random_secret(fresh_settings, monkeypatch, tmp_path):
    monkeypatch.setattr(config, "_DEV_SECRET_FILE", tmp_path / "missing" / "secret")
    assert len(fresh_settings().jwt_secret) >= 32


def test_production_never_gets_a_generated_secret(fresh_settings, monkeypatch, tmp_path):
    monkeypatch.setenv("ENVIRONMENT", "production")
    assert fresh_settings().jwt_secret == ""
    assert list(tmp_path.iterdir()) == []


def test_the_generated_secret_is_git_ignored():
    path = str(config._DEV_SECRET_FILE)
    try:
        result = subprocess.run(["git", "check-ignore", "-q", path], cwd=REPO, check=False)
    except FileNotFoundError:
        pytest.skip("git is not installed")
    if result.returncode == 128:
        pytest.skip("not a git checkout")
    assert result.returncode == 0


# -------------------------------------------------------------- schema check


def test_production_needs_the_revoked_tokens_table(monkeypatch):
    engine = create_engine("sqlite://")
    monkeypatch.setattr(main, "engine", engine)
    with pytest.raises(RuntimeError, match="app.db.bootstrap init"):
        main._check_production_schema()
    Base.metadata.create_all(engine)
    main._check_production_schema()


def test_postgres_keeps_versions_when_a_block_is_deleted():
    """No foreign key, so no cascade can remove append-only rows."""
    assert not Base.metadata.tables["content_versions"].c.content_block_id.foreign_keys


def test_app_starts_without_any_configuration(tmp_path):
    """The documented local command needs no .env. In its own folder, so it
    does not open the developer's database."""
    code = (
        "import sys; from pathlib import Path; from app.core import config; "
        "config._DEV_SECRET_FILE = Path(sys.argv[1]) / 'secret'; "
        "from app.main import app"
    )
    env = {
        key: value
        for key, value in os.environ.items()
        if key.upper() not in {"ENVIRONMENT", "JWT_SECRET", "DATABASE_URL", "COOKIE_SECURE"}
    }
    env["PYTHONPATH"] = str(REPO / "backend")
    result = subprocess.run(
        [sys.executable, "-c", code, str(tmp_path)],
        cwd=tmp_path, env=env, capture_output=True, text=True, check=False,
    )
    assert result.returncode == 0, result.stderr
