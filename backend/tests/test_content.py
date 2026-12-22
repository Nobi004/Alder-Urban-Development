"""Content blocks: free-form types, sub-key audit, publish lifecycle, RBAC."""

from tests.conftest import audit_entries, login

CONTENT = "/api/v1/content"


def _create(client, **overrides):
    payload = {
        "block_type": "hero",
        "locale": "en",
        "entity_id": "",
        "content": {"heading": "Build the future"},
        "status": "draft",
        **overrides,
    }
    resp = client.post(CONTENT, json=payload)
    assert resp.status_code == 201, resp.text
    return resp.json()


def test_create_singleton_and_sector_variants(client):
    login(client, "super@alder.dev")
    hero = _create(client)  # entity_id defaults to ''
    scene = _create(
        client, block_type="sector_scene", entity_id="food", locale="ar",
        content={"heading": "قطاع الأغذية"},
    )
    assert hero["entity_id"] == ""
    assert scene["entity_id"] == "food"
    assert scene["published_at"] is None


def test_free_form_block_types_are_allowed(client):
    login(client, "super@alder.dev")
    block = _create(client, block_type="announcements")
    assert block["block_type"] == "announcements"


def test_duplicate_scope_is_409(client):
    login(client, "super@alder.dev")
    _create(client)
    resp = client.post(
        CONTENT,
        json={"block_type": "hero", "locale": "en", "entity_id": "", "content": {}},
    )
    assert resp.status_code == 409


def test_list_filters(client):
    login(client, "super@alder.dev")
    _create(client)  # hero/en
    _create(client, locale="ar", content={"heading": "المستقبل"})
    _create(client, block_type="intro", content={"heading": "Who we are"})

    assert len(client.get(CONTENT).json()) == 3
    assert len(client.get(CONTENT, params={"locale": "ar"}).json()) == 1
    assert len(client.get(CONTENT, params={"block_type": "intro"}).json()) == 1
    assert len(client.get(CONTENT, params={"status": "draft"}).json()) == 3
    assert len(client.get(CONTENT, params={"status": "published"}).json()) == 0


def test_content_update_audits_subkeys(client):
    login(client, "super@alder.dev")
    block = _create(
        client, content={"heading": "Old", "subheading": "Keep"}
    )

    resp = client.put(
        f"{CONTENT}/{block['id']}",
        json={"content": {"heading": "New", "subheading": "Keep", "cta": "Go"}},
    )
    assert resp.status_code == 200
    assert resp.json()["updated_fields"] == ["content"]

    entries = audit_entries(client, entity_type="content_blocks", action="update")
    by_field = {e["field_path"]: e for e in entries}
    assert by_field["content.heading"]["old_value"] == "Old"
    assert by_field["content.heading"]["new_value"] == "New"
    assert by_field["content.cta"]["old_value"] is None
    assert by_field["content.cta"]["new_value"] == "Go"
    assert "content.subheading" not in by_field  # unchanged


def test_publish_lifecycle(client):
    login(client, "super@alder.dev")
    block = _create(client)

    resp = client.put(f"{CONTENT}/{block['id']}", json={"status": "published"})
    body = resp.json()
    assert body["block"]["status"] == "published"
    assert body["block"]["published_at"] is not None
    publish_entries = audit_entries(client, entity_type="content_blocks", action="publish")
    assert len(publish_entries) == 1
    assert publish_entries[0]["field_path"] == "status"

    resp = client.put(f"{CONTENT}/{block['id']}", json={"status": "draft"})
    assert resp.json()["block"]["published_at"] is None
    unpublish = audit_entries(client, entity_type="content_blocks", action="unpublish")
    assert len(unpublish) == 1


def test_scope_change_conflicts_are_409(client):
    login(client, "super@alder.dev")
    _create(client, locale="en")
    other = _create(client, locale="ar")

    # moving the AR block onto the EN scope must fail
    resp = client.put(f"{CONTENT}/{other['id']}", json={"locale": "en"})
    assert resp.status_code == 409


def test_delete(client):
    login(client, "super@alder.dev")
    block = _create(client, status="published")

    assert client.delete(f"{CONTENT}/{block['id']}").status_code == 200
    assert client.get(CONTENT).json() == []
    entries = audit_entries(client, entity_type="content_blocks", action="delete")
    assert len(entries) == 1
    assert entries[0]["old_value"]["block_type"] == "hero"


def test_oversized_content_is_422(client):
    login(client, "super@alder.dev")
    resp = client.post(
        CONTENT,
        json={
            "block_type": "hero",
            "locale": "en",
            "content": {"body": "x" * 600_000},
        },
    )
    assert resp.status_code == 422


def test_rbac(client):
    assert client.get(CONTENT).status_code == 200

    # editor with content_blocks edit scope: edit yes, delete no
    login(client, "editor@alder.dev")
    block = _create(client)
    assert client.put(
        f"{CONTENT}/{block['id']}", json={"content": {"heading": "edited"}}
    ).status_code == 200
    assert client.delete(f"{CONTENT}/{block['id']}").status_code == 403

    # no grants
    client.post("/api/v1/auth/logout")
    login(client, "stranger@alder.dev")
    assert client.get(CONTENT).status_code == 200
    assert client.post(
        CONTENT, json={"block_type": "hero", "locale": "en", "content": {}}
    ).status_code == 403


def test_super_admin_bypass(client):
    login(client, "super@alder.dev")  # no scope rows at all
    block = _create(client)
    assert client.delete(f"{CONTENT}/{block['id']}").status_code == 200


# --------------------------------------------------------------------- versions


def test_version_created_on_update(client):
    login(client, "super@alder.dev")
    block = _create(client, content={"heading": "v1"})

    # First update creates version 1 (snapshot of v1 state)
    resp = client.put(
        f"{CONTENT}/{block['id']}",
        json={"content": {"heading": "v2"}},
    )
    assert resp.status_code == 200, resp.text

    # Second update creates version 2 (snapshot of v2 state)
    resp = client.put(
        f"{CONTENT}/{block['id']}",
        json={"content": {"heading": "v3"}},
    )
    assert resp.status_code == 200, resp.text

    versions = client.get(f"{CONTENT}/{block['id']}/versions").json()
    assert len(versions["versions"]) == 2
    # versions are ordered descending: version 2 first, then version 1
    # version 2 = snapshot of {"heading": "v2"}
    assert versions["versions"][0]["content"]["heading"] == "v2"
    assert versions["versions"][0]["version_number"] == 2
    # version 1 = snapshot of {"heading": "v1"}
    assert versions["versions"][1]["content"]["heading"] == "v1"
    assert versions["versions"][1]["version_number"] == 1


def test_restore_version(client):
    login(client, "super@alder.dev")
    block = _create(client, content={"heading": "original"})

    # Update to v2
    client.put(
        f"{CONTENT}/{block['id']}",
        json={"content": {"heading": "updated"}},
    )

    # Get versions
    versions = client.get(f"{CONTENT}/{block['id']}/versions").json()
    assert len(versions["versions"]) == 1
    version_number = versions["versions"][0]["version_number"]

    # Restore version 1
    resp = client.post(
        f"{CONTENT}/{block['id']}/versions/{version_number}/restore",
    )
    assert resp.status_code == 200, resp.text
    assert resp.json()["block"]["content"]["heading"] == "original"

    # Restoring creates a new version (snapshot of pre-restore state)
    versions_after = client.get(f"{CONTENT}/{block['id']}/versions").json()
    assert len(versions_after["versions"]) == 2


def test_version_404_when_not_found(client):
    login(client, "super@alder.dev")
    block = _create(client)

    resp = client.post(f"{CONTENT}/{block['id']}/versions/999/restore")
    assert resp.status_code == 404


def test_versions_require_super_admin(client):
    login(client, "editor@alder.dev")
    block = _create(client)
    client.put(
        f"{CONTENT}/{block['id']}",
        json={"content": {"heading": "updated"}},
    )

    resp = client.get(f"{CONTENT}/{block['id']}/versions")
    assert resp.status_code == 403


# --------------------------------------------------------------------- audit export


AUDIT_EXPORT = "/api/v1/audit/export"


def test_audit_export_csv(client):
    login(client, "super@alder.dev")
    _create(client)

    resp = client.get(AUDIT_EXPORT)
    assert resp.status_code == 200, resp.text
    assert "text/csv" in resp.headers["content-type"]
    assert "attachment; filename=audit_export.csv" in resp.headers["content-disposition"]

    content = resp.text
    assert "id,occurred_at,actor_id,actor_email" in content
    assert "content_blocks" in content


def test_audit_export_requires_super_admin(client):
    login(client, "editor@alder.dev")
    resp = client.get(AUDIT_EXPORT)
    assert resp.status_code == 403
