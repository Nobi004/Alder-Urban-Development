"""User management and scope grants — super_admin only."""

from tests.conftest import audit_entries, login

USERS = "/api/v1/users"


def _create_user_payload(email="new@alder.dev", name="New User", role="editor", password="NewPass123!"):
    return {"email": email, "name": name, "role": role, "password": password}


def test_list_users_super_admin(client):
    login(client, "super@alder.dev")
    resp = client.get(USERS)
    assert resp.status_code == 200, resp.text
    emails = {u["email"] for u in resp.json()}
    assert "super@alder.dev" in emails
    assert "editor@alder.dev" in emails


def test_create_user(client):
    login(client, "super@alder.dev")
    before = len(client.get(USERS).json())
    resp = client.post(USERS, json=_create_user_payload())
    assert resp.status_code == 201, resp.text
    body = resp.json()
    assert body["email"] == "new@alder.dev"
    assert body["name"] == "New User"
    assert body["role"] == "editor"
    assert body["is_active"] is True
    assert len(client.get(USERS).json()) == before + 1

    entries = audit_entries(client, entity_type="users", action="create")
    assert len(entries) == 1
    assert entries[0]["new_value"]["email"] == "new@alder.dev"


def test_create_user_duplicate_email(client):
    login(client, "super@alder.dev")
    client.post(USERS, json=_create_user_payload())
    resp = client.post(USERS, json=_create_user_payload())
    assert resp.status_code == 409


def test_create_user_weak_password(client):
    login(client, "super@alder.dev")
    resp = client.post(USERS, json=_create_user_payload(password="short"))
    assert resp.status_code == 422


def test_get_user_with_scopes(client):
    login(client, "super@alder.dev")
    # editor@alder.dev already has scopes seeded
    resp = client.get(f"{USERS}/editor@alder.dev") if False else None
    # Look up editor's id first
    users = client.get(USERS).json()
    editor = next(u for u in users if u["email"] == "editor@alder.dev")
    resp = client.get(f"{USERS}/{editor['id']}")
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["email"] == "editor@alder.dev"
    assert "scopes" in body
    assert len(body["scopes"]) > 0


def test_update_user(client):
    login(client, "super@alder.dev")
    users = client.get(USERS).json()
    target = next(u for u in users if u["email"] == "stranger@alder.dev")
    resp = client.put(f"{USERS}/{target['id']}", json={"role": "reviewer", "is_active": False})
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["role"] == "reviewer"
    assert body["is_active"] is False

    entries = audit_entries(client, entity_type="users", action="update")
    by_field = {e["field_path"]: e for e in entries if e["field_path"] != "scopes"}
    # role and is_active are top-level fields
    assert any(e["field_path"] == "role" for e in entries)
    assert any(e["field_path"] == "is_active" for e in entries)


def test_update_user_password(client):
    login(client, "super@alder.dev")
    users = client.get(USERS).json()
    target = next(u for u in users if u["email"] == "stranger@alder.dev")
    resp = client.put(f"{USERS}/{target['id']}", json={"password": "StrangerNew123!"})
    assert resp.status_code == 200, resp.text
    assert resp.json()["role"] == "editor"  # unchanged


def test_cannot_deactivate_self(client):
    login(client, "super@alder.dev")
    users = client.get(USERS).json()
    me = next(u for u in users if u["email"] == "super@alder.dev")
    resp = client.delete(f"{USERS}/{me['id']}")
    assert resp.status_code == 400


def test_cannot_deactivate_self(client):
    login(client, "super@alder.dev")
    users = client.get(USERS).json()
    me = next(u for u in users if u["email"] == "super@alder.dev")
    resp = client.delete(f"{USERS}/{me['id']}")
    assert resp.status_code == 400
    assert "Cannot deactivate yourself" in resp.json()["detail"]


def test_deactivate_user(client):
    login(client, "super@alder.dev")
    users = client.get(USERS).json()
    target = next(u for u in users if u["email"] == "stranger@alder.dev")
    resp = client.delete(f"{USERS}/{target['id']}")
    assert resp.status_code == 200, resp.text
    assert resp.json() == {"ok": True}

    # User is now inactive — should not appear... actually they still appear in list but inactive
    users_after = client.get(USERS).json()
    deactivated = next(u for u in users_after if u["id"] == target["id"])
    assert deactivated["is_active"] is False

    entries = audit_entries(client, entity_type="users", action="delete")
    assert len(entries) >= 1


def test_rbac_users_super_admin_only(client):
    # stranger (editor, no scopes) cannot access user management
    login(client, "stranger@alder.dev")
    assert client.get(USERS).status_code == 403
    assert client.post(USERS, json=_create_user_payload()).status_code == 403

    # viewer also cannot
    client.post("/api/v1/auth/logout")
    login(client, "viewer@alder.dev")
    assert client.get(USERS).status_code == 403


def test_replace_scopes(client):
    login(client, "super@alder.dev")
    users = client.get(USERS).json()
    target = next(u for u in users if u["email"] == "stranger@alder.dev")

    grants = [
        {"entity_type": "site_settings", "sector": "", "can_view": True, "can_edit": True, "can_publish": False, "can_delete": False},
        {"entity_type": "nav", "sector": "", "can_view": True, "can_edit": False, "can_publish": False, "can_delete": False},
    ]
    resp = client.put(f"{USERS}/{target['id']}/scopes", json=grants)
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert len(body["scopes"]) == 2
    assert body["scopes"][0]["entity_type"] == "site_settings"
    assert body["scopes"][0]["can_edit"] is True
    assert body["scopes"][1]["entity_type"] == "nav"
    assert body["scopes"][1]["can_edit"] is False

    entries = audit_entries(client, entity_type="users", action="update")
    scope_entries = [e for e in entries if e["field_path"] == "scopes"]
    assert len(scope_entries) >= 1


def test_replace_scopes_invalid_entity(client):
    login(client, "super@alder.dev")
    users = client.get(USERS).json()
    target = next(u for u in users if u["email"] == "stranger@alder.dev")
    resp = client.put(
        f"{USERS}/{target['id']}/scopes",
        json=[{"entity_type": "nonexistent", "sector": "", "can_view": True}],
    )
    assert resp.status_code == 422


def test_grant_and_revoke_scope(client):
    login(client, "super@alder.dev")
    users = client.get(USERS).json()
    target = next(u for u in users if u["email"] == "stranger@alder.dev")

    # Grant a scope
    resp = client.post(
        f"{USERS}/{target['id']}/scopes",
        json={"entity_type": "media", "sector": "food", "can_edit": True},
    )
    assert resp.status_code == 201, resp.text
    scope = resp.json()
    assert scope["entity_type"] == "media"
    assert scope["sector"] == "food"
    scope_id = scope["id"]

    # Duplicate grant should fail
    resp = client.post(
        f"{USERS}/{target['id']}/scopes",
        json={"entity_type": "media", "sector": "food", "can_edit": True},
    )
    assert resp.status_code == 409

    # List scopes
    scopes = client.get(f"{USERS}/{target['id']}/scopes").json()
    assert any(s["id"] == scope_id for s in scopes)

    # Revoke
    resp = client.delete(f"{USERS}/{target['id']}/scopes/{scope_id}")
    assert resp.status_code == 200, resp.text
    assert resp.json() == {"ok": True}

    scopes_after = client.get(f"{USERS}/{target['id']}/scopes").json()
    assert not any(s["id"] == scope_id for s in scopes_after)

    entries = audit_entries(client, entity_type="users", action="delete")
    scope_entries = [e for e in entries if e.get("field_path") == "scopes"]
    assert len(scope_entries) >= 1


def test_grant_scope_invalid_entity(client):
    login(client, "super@alder.dev")
    users = client.get(USERS).json()
    target = next(u for u in users if u["email"] == "stranger@alder.dev")
    resp = client.post(
        f"{USERS}/{target['id']}/scopes",
        json={"entity_type": "bogus", "sector": "", "can_view": True},
    )
    assert resp.status_code == 422


def test_super_admin_bypasses_scopes(client):
    login(client, "super@alder.dev")  # no scope rows seeded for super_admin
    users = client.get(USERS).json()
    assert len(users) >= 1
    target = users[0]["id"]
    assert client.put(f"{USERS}/{target}", json={"name": "Renamed"}).status_code == 200
