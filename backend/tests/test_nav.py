"""Nav items: CRUD, per-field audit, ordering, RBAC, delete semantics."""

from tests.conftest import audit_entries, login

NAV = "/api/v1/nav"


def _create(client, **overrides):
    payload = {
        "label_en": "About",
        "label_ar": "من نحن",
        "href": "/en/about",
        **overrides,
    }
    resp = client.post(NAV, json=payload)
    assert resp.status_code == 201, resp.text
    return resp.json()


def test_create_then_list_is_sorted_by_sort_order(client):
    login(client, "super@alder.dev")
    _create(client, label_en="B", label_ar="ب", href="/en/b", sort_order=20)
    _create(client, label_en="A", label_ar="أ", href="/en/a", sort_order=10)

    resp = client.get(NAV)
    assert resp.status_code == 200
    items = resp.json()
    assert [i["label_en"] for i in items] == ["A", "B"]
    assert items[0]["id"]  # UUID assigned


def test_create_writes_audit_row(client):
    login(client, "super@alder.dev")
    item = _create(client)
    entries = audit_entries(client, entity_type="nav", action="create")
    assert len(entries) == 1
    assert entries[0]["entity_id"] == item["id"]
    assert entries[0]["actor_email"] == "super@alder.dev"
    assert entries[0]["new_value"]["label_en"] == "About"


def test_partial_update_audits_each_changed_field(client):
    login(client, "super@alder.dev")
    item = _create(client)

    resp = client.put(
        f"{NAV}/{item['id']}", json={"label_en": "About us", "is_visible": False}
    )
    assert resp.status_code == 200
    body = resp.json()
    assert set(body["updated_fields"]) == {"label_en", "is_visible"}
    assert body["item"]["label_en"] == "About us"
    assert body["item"]["label_ar"] == "من نحن"  # untouched

    entries = audit_entries(client, entity_type="nav", action="update")
    by_field = {e["field_path"]: e for e in entries}
    assert by_field["label_en"]["old_value"] == "About"
    assert by_field["label_en"]["new_value"] == "About us"
    assert by_field["is_visible"]["new_value"] is False


def test_identical_update_produces_no_audit_rows(client):
    login(client, "super@alder.dev")
    item = _create(client)
    client.put(f"{NAV}/{item['id']}", json={"label_en": "About"})
    before = len(audit_entries(client, entity_type="nav", action="update"))

    resp = client.put(f"{NAV}/{item['id']}", json={"label_en": "About"})
    assert resp.json()["updated_fields"] == []
    after = len(audit_entries(client, entity_type="nav", action="update"))
    assert after == before


def test_delete_removes_item_and_audits_snapshot(client):
    login(client, "super@alder.dev")
    item = _create(client)

    resp = client.delete(f"{NAV}/{item['id']}")
    assert resp.status_code == 200
    assert client.get(NAV).json() == []

    entries = audit_entries(client, entity_type="nav", action="delete")
    assert len(entries) == 1
    assert entries[0]["old_value"]["label_en"] == "About"


def test_deleting_parent_promotes_children(client):
    login(client, "super@alder.dev")
    parent = _create(client, label_en="Parent", label_ar="أب", href="/en/p")
    child = _create(
        client,
        label_en="Child",
        label_ar="طفل",
        href="/en/c",
        parent_id=parent["id"],
    )

    client.delete(f"{NAV}/{parent['id']}")
    items = {i["id"]: i for i in client.get(NAV).json()}
    assert child["id"] in items
    assert items[child["id"]]["parent_id"] is None

    # the promotion itself is on the child's audit trail
    entries = audit_entries(client, entity_type="nav", action="update")
    promotions = [e for e in entries if e["entity_id"] == child["id"]]
    assert len(promotions) == 1
    assert promotions[0]["field_path"] == "parent_id"
    assert promotions[0]["old_value"] == parent["id"]
    assert promotions[0]["new_value"] is None


def test_rbac(client):
    # unauthenticated
    assert client.get(NAV).status_code == 200
    assert client.post(NAV, json={}).status_code == 401

    # editor with nav edit scope: create/update yes, delete no (can_delete=False)
    login(client, "editor@alder.dev")
    item = _create(client)
    assert client.put(f"{NAV}/{item['id']}", json={"sort_order": 5}).status_code == 200
    assert client.delete(f"{NAV}/{item['id']}").status_code == 403

    # editor without any nav grant
    client.post("/api/v1/auth/logout")
    login(client, "stranger@alder.dev")
    assert client.get(NAV).status_code == 200
    assert client.post(NAV, json={"label_en": "x", "label_ar": "x", "href": "/x"}).status_code == 403

    # viewer has only a site_settings view grant
    client.post("/api/v1/auth/logout")
    login(client, "viewer@alder.dev")
    assert client.get(NAV).status_code == 200


def test_super_admin_can_delete(client):
    login(client, "super@alder.dev")
    item = _create(client)
    assert client.delete(f"{NAV}/{item['id']}").status_code == 200
