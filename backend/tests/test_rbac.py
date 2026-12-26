"""RBAC: roles, scopes, super_admin bypass, audit reader lock-down."""

from tests.conftest import login

SETTINGS = "/api/v1/settings/site"
NEW_LOGO = {"logo_en": "/brand/logo.svg"}


def test_super_admin_bypasses_scopes(client):
    login(client, "super@alder.dev")  # no scope rows seeded for this user
    assert client.get(SETTINGS).status_code == 200
    assert client.put(SETTINGS, json=NEW_LOGO).status_code == 200


def test_editor_with_scope_can_edit(client):
    login(client, "editor@alder.dev")
    resp = client.put(SETTINGS, json=NEW_LOGO)
    assert resp.status_code == 200
    assert resp.json()["updated_fields"] == ["logo_en"]


def test_editor_without_scope_is_denied_read_and_write(client):
    login(client, "stranger@alder.dev")
    assert client.get(SETTINGS).status_code == 403
    assert client.put(SETTINGS, json=NEW_LOGO).status_code == 403


def test_viewer_can_read_but_not_write(client):
    login(client, "viewer@alder.dev")
    assert client.get(SETTINGS).status_code == 200
    assert client.put(SETTINGS, json=NEW_LOGO).status_code == 403


def test_unauthenticated_is_401_not_403(client):
    assert client.get(SETTINGS).status_code == 401
    assert client.put(SETTINGS, json=NEW_LOGO).status_code == 401


def test_audit_reader_is_super_admin_only(client):
    assert client.get("/api/v1/audit").status_code == 401

    login(client, "editor@alder.dev")
    assert client.get("/api/v1/audit").status_code == 403

    # (logout clears the cookie, so the next login is clean)
    client.post("/api/v1/auth/logout")
    login(client, "super@alder.dev")
    assert client.get("/api/v1/audit").status_code == 200
