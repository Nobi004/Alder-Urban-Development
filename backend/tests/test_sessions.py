"""Sessions ending on the server, login throttling, and the visitor's address."""

from datetime import timedelta

import pytest
from sqlalchemy import func, select
from starlette.requests import Request

from app.api.deps import get_client_context
from app.api.routes import auth
from app.core.config import get_settings
from app.db.base import utcnow
from app.db.models import AuditLog, RevokedToken, User
from app.services import login_throttle
from tests.conftest import PASSWORD, login

LOGIN = "/api/v1/auth/login"
ME = "/api/v1/auth/me"
USERS = "/api/v1/users"
SUPER = "super@alder.dev"
EDITOR = "editor@alder.dev"


def _token(client, email) -> dict[str, str]:
    """Sign in and return the session as a header, leaving no cookie behind."""
    login(client, email)
    token = client.cookies["alder_session"]
    client.cookies.clear()
    return {"authorization": f"Bearer {token}"}


def _user_id(session_factory, email) -> str:
    with session_factory() as db:
        return db.scalar(select(User.id).where(User.email == email))


# ----------------------------------------------------------------- sessions


def test_logout_ends_the_session_for_a_copied_token(client, session_factory):
    login(client, EDITOR)
    copied = {"authorization": f"Bearer {client.cookies['alder_session']}"}
    assert client.get(ME, headers=copied).status_code == 200
    other_device = _token(client, EDITOR)

    client.cookies.set("alder_session", copied["authorization"].split()[1])
    assert client.post("/api/v1/auth/logout").status_code == 200
    assert client.get(ME, headers=copied).status_code == 401
    # Signing out here does not sign out elsewhere.
    assert client.get(ME, headers=other_device).status_code == 200

    # A second sign-out of the same session changes and records nothing.
    assert client.post("/api/v1/auth/logout", headers=copied).status_code == 200
    with session_factory() as db:
        assert db.scalar(select(func.count()).select_from(RevokedToken)) == 1
        logouts = select(func.count()).select_from(AuditLog).where(AuditLog.action == "logout")
        assert db.scalar(logouts) == 1


def test_a_revoked_token_sees_no_drafts(client):
    """The open routes use the optional-user check, which must agree."""
    from tests.test_b6 import NEWS, NEWS_PAYLOAD

    session = _token(client, SUPER)
    assert client.post(NEWS, json=NEWS_PAYLOAD, headers=session).status_code == 201
    assert len(client.get(NEWS, headers=session).json()) == 1
    client.post("/api/v1/auth/logout", headers=session)
    assert client.get(NEWS, headers=session).json() == []


def test_expired_revocations_are_cleaned_up(client, session_factory):
    with session_factory() as db:
        db.add(RevokedToken(jti="long-gone", expires_at=1))
        db.commit()
    login(client, EDITOR)
    client.post("/api/v1/auth/logout")
    with session_factory() as db:
        assert db.get(RevokedToken, "long-gone") is None
        assert db.scalar(select(func.count()).select_from(RevokedToken)) == 1


def test_changing_a_password_ends_that_users_sessions(client, session_factory):
    editor = _token(client, EDITOR)
    admin = _token(client, SUPER)
    editor_id = _user_id(session_factory, EDITOR)

    renamed = client.put(f"{USERS}/{editor_id}", json={"name": "New"}, headers=admin)
    assert renamed.status_code == 200
    assert client.get(ME, headers=editor).status_code == 200

    changed = client.put(
        f"{USERS}/{editor_id}", json={"password": "another-long-one"}, headers=admin
    )
    assert changed.status_code == 200
    assert client.get(ME, headers=editor).status_code == 401
    assert client.get(ME, headers=admin).status_code == 200
    login(client, EDITOR, "another-long-one")


def test_deactivating_a_user_ends_their_session(client, session_factory):
    editor = _token(client, EDITOR)
    admin = _token(client, SUPER)
    editor_id = _user_id(session_factory, EDITOR)
    assert client.delete(f"{USERS}/{editor_id}", headers=admin).status_code == 200
    assert client.get(ME, headers=editor).status_code == 401


def test_tokens_without_the_new_claims_are_refused(client, session_factory):
    from jose import jwt

    settings = get_settings()
    old = jwt.encode(
        {
            "sub": _user_id(session_factory, SUPER),
            "role": "super_admin",
            "exp": utcnow() + timedelta(hours=1),
        },
        settings.jwt_secret,
        algorithm="HS256",
    )
    assert client.get(ME, headers={"authorization": f"Bearer {old}"}).status_code == 401


# ---------------------------------------------------------------- throttling


def _add_failures(session_factory, count, *, email, ip, age=timedelta(0)):
    with session_factory() as db:
        for _ in range(count):
            db.add(
                AuditLog(
                    actor_email=email,
                    entity_type="auth",
                    entity_id=email,
                    action="login",
                    new_value={"result": "failed"},
                    ip_address=ip,
                    occurred_at=utcnow() - age,
                )
            )
        db.commit()


def _try(client, email=SUPER, password=PASSWORD):
    return client.post(LOGIN, json={"email": email, "password": password})


def _audit_count(session_factory) -> int:
    with session_factory() as db:
        return db.scalar(select(func.count()).select_from(AuditLog))


@pytest.mark.parametrize("email", [SUPER, "ghost@alder.dev"])
def test_repeated_failures_are_refused_without_growing_the_log(client, session_factory, email):
    for _ in range(login_throttle.MAX_PER_ACCOUNT_AND_IP):
        assert _try(client, email, "wrong").status_code == 401
    before = _audit_count(session_factory)
    for _ in range(3):
        resp = _try(client, email)  # refused even with the right password
        assert resp.status_code == 429
        assert 0 < int(resp.headers["retry-after"]) <= 600
        assert "Too many" in resp.json()["detail"]
    assert _audit_count(session_factory) == before
    # Another account on the same address still works.
    assert _try(client, EDITOR).status_code == 200


def test_the_block_ends_by_itself(client, session_factory):
    _add_failures(
        session_factory, 100, email=SUPER, ip="testclient", age=login_throttle.WINDOW
    )
    assert _try(client).status_code == 200


def test_one_address_cannot_try_many_accounts(client, session_factory):
    for n in range(login_throttle.MAX_PER_IP):
        _add_failures(session_factory, 1, email=f"u{n}@alder.dev", ip="testclient")
    assert _try(client).status_code == 429


def test_many_addresses_cannot_guess_at_one_account(client, session_factory):
    for n in range(login_throttle.MAX_PER_ACCOUNT):
        _add_failures(session_factory, 1, email=SUPER, ip=f"203.0.113.{n}")
    assert _try(client).status_code == 429


def test_strangers_cannot_lock_out_an_admin_at_their_usual_address(client, session_factory):
    assert _try(client).status_code == 200
    for n in range(login_throttle.MAX_PER_ACCOUNT * 2):
        _add_failures(session_factory, 1, email=SUPER, ip=f"203.0.113.{n}")
    assert _try(client).status_code == 200


def test_a_password_is_checked_for_every_account(client, session_factory, monkeypatch):
    """Same work for unknown, inactive and active accounts: same time taken."""
    with session_factory() as db:
        db.scalar(select(User).where(User.email == EDITOR)).is_active = False
        db.commit()
    checked = []
    real = auth.verify_password
    monkeypatch.setattr(
        auth, "verify_password", lambda pw, hashed: checked.append(hashed) or real(pw, hashed)
    )
    for email in ("ghost@alder.dev", EDITOR, SUPER):
        assert _try(client, email, "wrong").status_code == 401
    # All real bcrypt hashes of the same cost.
    assert len(checked) == 3
    assert len({hashed.split("$")[2] for hashed in checked}) == 1


# ---------------------------------------------------------- client address


def _request(peer, *forwarded) -> Request:
    headers = [(b"x-forwarded-for", value.encode()) for value in forwarded]
    headers.append((b"user-agent", b"Browser/1.0"))
    return Request({"type": "http", "headers": headers, "client": peer and (peer, 1234)})


@pytest.mark.parametrize(
    "peer, forwarded, expected",
    [
        # A visitor reaching the API directly cannot choose their address.
        ("203.0.113.9", ["198.51.100.1"], "203.0.113.9"),
        # nginx -> FastAPI: nginx appends the real address to a forged one.
        ("127.0.0.1", ["198.51.100.1, 203.0.113.9"], "203.0.113.9"),
        ("::1", ["203.0.113.9"], "203.0.113.9"),
        ("::ffff:127.0.0.1", ["203.0.113.9"], "203.0.113.9"),
        # nginx -> Next -> FastAPI, with and without Next adding its caller.
        ("127.0.0.1", ["198.51.100.1, 203.0.113.9, 127.0.0.1"], "203.0.113.9"),
        ("127.0.0.1", ["198.51.100.1", "203.0.113.9"], "203.0.113.9"),
        # Ports and IPv6.
        ("127.0.0.1", ["203.0.113.9:5555"], "203.0.113.9"),
        ("127.0.0.1", ["[2001:db8::1]:5555"], "2001:db8::1"),
        ("127.0.0.1", ["2001:DB8::1"], "2001:db8::1"),
        # Nothing usable: the nearest address that is known.
        ("127.0.0.1", [], "127.0.0.1"),
        ("127.0.0.1", ["203.0.113.9, garbage"], "127.0.0.1"),
        ("127.0.0.1", ["127.0.0.1"], "127.0.0.1"),
        (None, ["203.0.113.9"], None),
    ],
)
def test_client_address(peer, forwarded, expected):
    assert get_client_context(_request(peer, *forwarded)) == (expected, "Browser/1.0")


def test_trusted_proxies_can_be_a_network(monkeypatch):
    request = _request("10.0.0.5", "203.0.113.9, 10.0.0.7")
    assert get_client_context(request)[0] == "10.0.0.5"
    monkeypatch.setattr(get_settings(), "trusted_proxies", "10.0.0.0/8")
    assert get_client_context(request)[0] == "203.0.113.9"


@pytest.mark.parametrize(
    "shared, sent, expected",
    [
        ("s3cret-of-both-apps", "s3cret-of-both-apps", "203.0.113.9"),
        ("s3cret-of-both-apps", "wrong", "192.0.2.10"),
        ("s3cret-of-both-apps", None, "192.0.2.10"),
        ("", "", "192.0.2.10"),  # no secret set: an empty header proves nothing
    ],
)
def test_the_website_vouches_for_the_address(monkeypatch, shared, sent, expected):
    """A hosted Next.js calls from any address, so it sends the shared secret."""
    monkeypatch.setattr(get_settings(), "revalidate_secret", shared)
    # Further left is what the visitor claimed.
    request = _request("192.0.2.10", "198.51.100.1, 203.0.113.9")
    if sent is not None:
        request.scope["headers"].append((b"x-alder-proxy-secret", sent.encode()))
    assert get_client_context(request)[0] == expected
