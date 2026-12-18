"""Audit trail: per-field rows with exact old/new values, immutability,
filters and ordering."""

import pytest
from sqlalchemy import select
from sqlalchemy.exc import InvalidRequestError

from app.db.models import AuditLog
from tests.conftest import audit_entries, login

SETTINGS = "/api/v1/settings/site"


def _seed_three_field_edit(client):
    login(client, "super@alder.dev")
    resp = client.put(
        SETTINGS,
        json={
            "logo_en": "v1",
            "footer_copyright_en": "old copyright",
            "ga4_measurement_id": "G-OLD",
        },
    )
    assert resp.status_code == 200
    client.put(
        SETTINGS,
        json={"logo_en": "v2", "footer_copyright_en": "new copyright"},
    )


def test_one_row_per_changed_field_with_exact_old_new(client):
    _seed_three_field_edit(client)

    entries = audit_entries(
        client, entity_type="site_settings", action="update"
    )
    # 3 fields on the first save + 2 on the second = 5 rows.
    assert len(entries) == 5

    by_field = {(e["field_path"], e["old_value"], e["new_value"]) for e in entries}
    assert ("logo_en", None, "v1") in by_field
    assert ("logo_en", "v1", "v2") in by_field
    assert ("footer_copyright_en", "old copyright", "new copyright") in by_field
    assert ("ga4_measurement_id", None, "G-OLD") in by_field

    for e in entries:
        assert e["actor_email"] == "super@alder.dev"
        assert e["actor_id"]
        assert e["occurred_at"]


def test_actor_is_recorded_per_user(client):
    login(client, "super@alder.dev")
    client.put(SETTINGS, json={"logo_en": "by-super"})
    client.post("/api/v1/auth/logout")

    login(client, "editor@alder.dev")
    client.put(SETTINGS, json={"logo_ar": "by-editor"})

    # The audit reader is super_admin-only — switch back to read the trail.
    client.post("/api/v1/auth/logout")
    login(client, "super@alder.dev")
    entries = audit_entries(client, entity_type="site_settings")
    actors = {e["actor_email"] for e in entries}
    assert actors == {"super@alder.dev", "editor@alder.dev"}


def test_filters_action_actor_and_pagination(client):
    _seed_three_field_edit(client)

    updates = audit_entries(client, action="update")
    assert updates and all(e["action"] == "update" for e in updates)

    logins = audit_entries(client, action="login")
    assert logins and all(e["action"] == "login" for e in logins)

    by_actor = audit_entries(client, actor="super")
    assert by_actor and all("super" in e["actor_email"] for e in by_actor)

    page = audit_entries(client, limit=2)
    assert len(page) == 2

    resp = client.get("/api/v1/audit", params={"limit": 2, "offset": 2})
    body = resp.json()
    assert body["total"] == 5 + 1  # 5 updates + 1 successful login
    assert body["offset"] == 2
    assert [i["id"] for i in body["items"]] != [i["id"] for i in page]


def test_ordering_is_newest_first(client):
    _seed_three_field_edit(client)
    entries = audit_entries(client, entity_type="site_settings")
    stamps = [e["occurred_at"] for e in entries]
    assert stamps == sorted(stamps, reverse=True)


def test_rows_cannot_be_updated_or_deleted(client, session_factory):
    _seed_three_field_edit(client)

    with session_factory() as db:
        row = db.scalars(select(AuditLog).limit(1)).one()

        row.ip_address = "6.6.6.6"
        with pytest.raises(InvalidRequestError, match="append-only"):
            db.commit()
        db.rollback()

        db.delete(row)
        with pytest.raises(InvalidRequestError, match="append-only"):
            db.commit()
        db.rollback()

    # The row survived both attempts.
    with session_factory() as db:
        assert db.scalars(select(AuditLog).limit(1)).one() is not None
