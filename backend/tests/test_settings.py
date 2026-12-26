"""Site settings: defaults on read, partial writes, idempotent re-saves."""

from tests.conftest import audit_entries, login

SETTINGS = "/api/v1/settings/site"


def _read(client):
    resp = client.get(SETTINGS)
    assert resp.status_code == 200, resp.text
    return resp.json()


def test_get_returns_defaults_before_row_exists(client):
    login(client, "super@alder.dev")
    data = _read(client)
    assert data["logo_en"] is None
    assert data["social_links"] == {}
    assert data["updated_at"] is None


def test_put_then_get_roundtrips(client):
    login(client, "super@alder.dev")
    resp = client.put(
        SETTINGS,
        json={
            "logo_en": "/brand/alder-logo.svg",
            "footer_copyright_en": "© 2026 Alder Urban Development",
            "social_links": {"linkedin": "https://linkedin.com/company/alder"},
            "ga4_measurement_id": "G-XXXXXXX",
        },
    )
    assert resp.status_code == 200
    assert set(resp.json()["updated_fields"]) == {
        "logo_en",
        "footer_copyright_en",
        "social_links",
        "ga4_measurement_id",
    }

    data = _read(client)
    assert data["logo_en"] == "/brand/alder-logo.svg"
    assert data["social_links"] == {"linkedin": "https://linkedin.com/company/alder"}
    assert data["ga4_measurement_id"] == "G-XXXXXXX"
    assert "updated_by" not in data  # no staff ids in responses


def test_partial_put_preserves_other_fields(client):
    login(client, "super@alder.dev")
    client.put(SETTINGS, json={"logo_en": "A"})
    client.put(SETTINGS, json={"logo_ar": "B"})
    data = _read(client)
    assert data["logo_en"] == "A"
    assert data["logo_ar"] == "B"


def test_no_op_put_reports_no_changes(client):
    login(client, "super@alder.dev")
    client.put(SETTINGS, json={"logo_en": "same"})
    before = len(audit_entries(client, entity_type="site_settings"))

    resp = client.put(SETTINGS, json={"logo_en": "same"})
    assert resp.status_code == 200
    assert resp.json()["updated_fields"] == []

    after = len(audit_entries(client, entity_type="site_settings"))
    assert after == before, "identical value must not produce a new audit row"


def test_empty_body_is_valid_noop(client):
    login(client, "super@alder.dev")
    resp = client.put(SETTINGS, json={})
    assert resp.status_code == 200
    assert resp.json()["updated_fields"] == []
