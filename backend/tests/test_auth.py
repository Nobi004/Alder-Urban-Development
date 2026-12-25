"""Auth: login cookie, /me, logout, failed-attempt auditing."""

from tests.conftest import PASSWORD, audit_entries, login


def test_login_sets_cookie_and_me_returns_user(client):
    me = login(client, "super@alder.dev")
    assert me["role"] == "super_admin"
    assert "alder_session" in client.cookies

    resp = client.get("/api/v1/auth/me")
    assert resp.status_code == 200
    assert resp.json()["email"] == "super@alder.dev"


def test_me_requires_session(client):
    resp = client.get("/api/v1/auth/me")
    assert resp.status_code == 401


def test_me_rejects_garbage_token(client):
    client.cookies.set("alder_session", "not-a-jwt")
    resp = client.get("/api/v1/auth/me")
    assert resp.status_code == 401
    client.cookies.delete("alder_session")


def test_wrong_password_is_401_and_audited(client):
    resp = client.post(
        "/api/v1/auth/login",
        json={"email": "super@alder.dev", "password": "wrong-password"},
    )
    assert resp.status_code == 401

    login(client, "super@alder.dev")
    entries = audit_entries(client, action="login")
    failed = [e for e in entries if e["new_value"] == {"result": "failed"}]
    assert failed, "failed login must be audited"
    assert failed[0]["actor_email"] == "super@alder.dev"
    assert failed[0]["actor_id"] is not None  # known user, wrong password


def test_unknown_email_login_is_401_and_audited_without_actor(client):
    resp = client.post(
        "/api/v1/auth/login",
        json={"email": "ghost@alder.dev", "password": "whatever"},
    )
    assert resp.status_code == 401

    login(client, "super@alder.dev")
    entries = audit_entries(client, action="login", actor="ghost")
    assert entries, "unknown-email attempt must still leave a trace"
    assert entries[0]["actor_id"] is None
    assert entries[0]["actor_email"] == "ghost@alder.dev"


def test_logout_clears_cookie_and_is_audited(client):
    login(client, "editor@alder.dev")
    resp = client.post("/api/v1/auth/logout")
    assert resp.status_code == 200
    assert client.cookies.get("alder_session") in (None, "")

    # Session is genuinely dead afterwards.
    assert client.get("/api/v1/auth/me").status_code == 401

    login(client, "super@alder.dev")
    entries = audit_entries(client, action="logout")
    assert any(e["actor_email"] == "editor@alder.dev" for e in entries)


def test_logout_without_session_still_succeeds(client):
    resp = client.post("/api/v1/auth/logout")
    assert resp.status_code == 200


def test_inactive_user_cannot_login(client, session_factory):
    with session_factory() as db:
        from app.db.models import User

        user = db.query(User).filter_by(email="viewer@alder.dev").one()
        user.is_active = False
        db.commit()

    resp = client.post(
        "/api/v1/auth/login",
        json={"email": "viewer@alder.dev", "password": PASSWORD},
    )
    assert resp.status_code == 401
