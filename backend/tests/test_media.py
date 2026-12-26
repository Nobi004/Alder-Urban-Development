"""Media library: CRUD, alt text per locale, replace, delete, RBAC."""

from pathlib import Path

from app.core.config import get_settings
from tests.conftest import audit_entries, login

MEDIA = "/api/v1/media"
PNG = b"\x89PNG\r\n\x1a\n fake-payload"


def _upload(client, filename="photo.png", content=PNG, content_type="image/png"):
    return client.post(
        "/api/v1/uploads", files={"file": (filename, content, content_type)}
    )


def _media_dir() -> Path:
    return get_settings().media_path


def test_upload_creates_media_row(client):
    login(client, "super@alder.dev")
    resp = _upload(client)
    assert resp.status_code == 201, resp.text
    body = resp.json()
    assert body["url"].startswith("/media/")

    media_rows = client.get(MEDIA).json()
    assert len(media_rows) == 1
    assert media_rows[0]["filename"] == body["filename"]
    assert media_rows[0]["url"] == body["url"]
    assert media_rows[0]["original_name"] == "photo.png"
    assert media_rows[0]["size"] == len(PNG)
    assert media_rows[0]["alt_en"] is None
    assert media_rows[0]["alt_ar"] is None

    stored = _media_dir() / body["filename"]
    assert stored.exists()
    assert stored.read_bytes() == PNG


def test_list_media_filters(client):
    login(client, "super@alder.dev")
    _upload(client, filename="a.png")
    _upload(
        client,
        filename="b.webp",
        content=b"RIFF\x10\x00\x00\x00WEBPVP8 ",
        content_type="image/webp",
    )

    rows = client.get(MEDIA).json()
    assert len(rows) == 2

    rows = client.get(MEDIA, params={"content_type": "image/webp"}).json()
    assert len(rows) == 1
    assert rows[0]["filename"].endswith(".webp")


def test_update_alt_text(client):
    login(client, "super@alder.dev")
    upload_resp = _upload(client)
    media_id = client.get(MEDIA).json()[0]["id"]

    resp = client.put(
        f"{MEDIA}/{media_id}",
        json={"alt_en": "Alder logo", "alt_ar": "شعار ألدر"},
    )
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert set(body["updated_fields"]) == {"alt_en", "alt_ar"}
    assert body["media"]["alt_en"] == "Alder logo"
    assert body["media"]["alt_ar"] == "شعار ألدر"

    entries = audit_entries(client, entity_type="media", action="update")
    by_field = {e["field_path"]: e for e in entries}
    assert by_field["alt_en"]["old_value"] is None
    assert by_field["alt_en"]["new_value"] == "Alder logo"
    assert by_field["alt_ar"]["old_value"] is None
    assert by_field["alt_ar"]["new_value"] == "شعار ألدر"


def test_identical_update_no_audit(client):
    login(client, "super@alder.dev")
    _upload(client)
    media_id = client.get(MEDIA).json()[0]["id"]

    client.put(f"{MEDIA}/{media_id}", json={"alt_en": "Same"})
    before = len(audit_entries(client, entity_type="media", action="update"))

    resp = client.put(f"{MEDIA}/{media_id}", json={"alt_en": "Same"})
    assert resp.json()["updated_fields"] == []
    after = len(audit_entries(client, entity_type="media", action="update"))
    assert after == before


def test_replace_media(client):
    login(client, "super@alder.dev")
    _upload(client, filename="old.png")
    media_id = client.get(MEDIA).json()[0]["id"]
    old_filename = client.get(MEDIA).json()[0]["filename"]

    new_png = b"\x89PNG\r\n\x1a\n new-content"
    resp = client.put(
        f"{MEDIA}/{media_id}/replace",
        files={"file": ("new.png", new_png, "image/png")},
    )
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert "replace" in body["updated_fields"]
    assert body["media"]["size"] == len(new_png)
    assert body["media"]["filename"] != old_filename

    # Old file removed, new file present
    media_dir = _media_dir()
    assert not (media_dir / old_filename).exists()
    assert (media_dir / body["media"]["filename"]).exists()

    entries = audit_entries(client, entity_type="media", action="replace")
    assert len(entries) == 1
    assert entries[0]["old_value"]["filename"] == old_filename
    assert entries[0]["new_value"]["filename"] == body["media"]["filename"]


def test_replace_rejects_bad_extension(client):
    login(client, "super@alder.dev")
    _upload(client)
    media_id = client.get(MEDIA).json()[0]["id"]

    resp = client.put(
        f"{MEDIA}/{media_id}/replace",
        files={"file": ("bad.exe", b"MZ...", "application/x-msdownload")},
    )
    assert resp.status_code == 400
    assert "not allowed" in resp.json()["detail"]


def test_delete_media(client):
    login(client, "super@alder.dev")
    _upload(client, filename="todelete.png")
    media_id = client.get(MEDIA).json()[0]["id"]
    filename = client.get(MEDIA).json()[0]["filename"]

    resp = client.delete(f"{MEDIA}/{media_id}")
    assert resp.status_code == 200
    assert resp.json() == {"ok": True}

    rows = client.get(MEDIA).json()
    assert len(rows) == 0

    media_dir = _media_dir()
    assert not (media_dir / filename).exists()

    entries = audit_entries(client, entity_type="media", action="delete")
    assert len(entries) == 1
    assert entries[0]["old_value"]["filename"] == filename


def test_rbac(client):
    # unauthenticated
    assert client.get(MEDIA).status_code == 200

    # editor with media edit+view grant
    login(client, "editor@alder.dev")
    assert client.get(MEDIA).status_code == 200
    _upload(client)
    media_id = client.get(MEDIA).json()[0]["id"]
    assert client.put(f"{MEDIA}/{media_id}", json={"alt_en": "test"}).status_code == 200
    assert client.delete(f"{MEDIA}/{media_id}").status_code == 200

    # stranger with no grants
    client.post("/api/v1/auth/logout")
    login(client, "stranger@alder.dev")
    assert client.get(MEDIA).status_code == 200
    assert client.put(f"{MEDIA}/{media_id}", json={"alt_en": "x"}).status_code == 403
    assert client.delete(f"{MEDIA}/{media_id}").status_code == 403


def test_super_admin_bypass(client):
    login(client, "super@alder.dev")  # no scope rows at all
    _upload(client)
    media_id = client.get(MEDIA).json()[0]["id"]
    assert client.put(f"{MEDIA}/{media_id}", json={"alt_en": "works"}).status_code == 200
    assert client.delete(f"{MEDIA}/{media_id}").status_code == 200
