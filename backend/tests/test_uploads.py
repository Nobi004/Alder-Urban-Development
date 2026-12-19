"""Uploads: allowlist, size cap, safe filenames, audit, RBAC."""

from pathlib import Path

from app.core.config import get_settings
from tests.conftest import audit_entries, login

UPLOADS = "/api/v1/uploads"
PNG = b"\x89PNG\r\n\x1a\n fake-payload"


def _upload(client, filename="photo.png", content=PNG, content_type="image/png"):
    return client.post(
        UPLOADS, files={"file": (filename, content, content_type)}
    )


def test_upload_writes_file_and_audits(client):
    login(client, "super@alder.dev")
    resp = _upload(client)
    assert resp.status_code == 201, resp.text
    body = resp.json()
    assert body["url"].startswith("/media/")
    assert body["url"].endswith(".png")
    assert body["size"] == len(PNG)

    stored = get_settings().media_path / body["filename"]
    assert stored.exists()
    assert stored.read_bytes() == PNG

    entries = audit_entries(client, entity_type="media", action="upload")
    assert len(entries) == 1
    assert entries[0]["new_value"]["url"] == body["url"]
    assert entries[0]["actor_email"] == "super@alder.dev"


def test_client_filename_is_never_used_for_storage(client):
    login(client, "super@alder.dev")
    resp = _upload(client, filename="../../evil.png")
    assert resp.status_code == 201, resp.text
    body = resp.json()
    # stored name is a bare uuid + ext — no separators, no traversal
    assert "/" not in body["filename"] and "\\" not in body["filename"]
    assert ".." not in body["filename"]
    assert (get_settings().media_path / body["filename"]).exists()


def test_disallowed_extension_is_400(client):
    login(client, "super@alder.dev")
    resp = _upload(client, filename="payload.exe", content=b"MZ...", content_type="application/x-msdownload")
    assert resp.status_code == 400
    assert "not allowed" in resp.json()["detail"]


def test_empty_file_is_400(client):
    login(client, "super@alder.dev")
    assert _upload(client, content=b"").status_code == 400


def test_oversize_file_is_413(client):
    login(client, "super@alder.dev")
    too_big = b"x" * (get_settings().max_upload_bytes + 1)
    assert _upload(client, content=too_big).status_code == 413


def test_upload_is_rejected_before_writing_when_invalid(client):
    login(client, "super@alder.dev")
    media_dir: Path = get_settings().media_path
    before = set(media_dir.glob("*")) if media_dir.exists() else set()

    _upload(client, filename="bad.txt", content=b"nope", content_type="text/plain")

    after = set(media_dir.glob("*")) if media_dir.exists() else set()
    assert after == before, "a rejected upload must not leave a file behind"


def test_rbac(client):
    assert _upload(client).status_code == 401

    login(client, "stranger@alder.dev")  # no media grant
    assert _upload(client).status_code == 403

    client.post("/api/v1/auth/logout")
    login(client, "editor@alder.dev")  # media edit granted
    assert _upload(client).status_code == 201
