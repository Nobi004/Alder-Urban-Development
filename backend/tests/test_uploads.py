"""Uploads: allowlist, size cap, safe filenames, audit, RBAC."""

from pathlib import Path

import pytest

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


@pytest.mark.parametrize(
    "filename, content, declared, stored_ext, stored_type",
    [
        ("a.jpeg", b"\xff\xd8\xff\xe0 x", "image/jpeg", ".jpg", "image/jpeg"),
        ("a.JPG", b"\xff\xd8\xff\xe0 x", "image/jpg", ".jpg", "image/jpeg"),
        ("a.png", PNG, "application/octet-stream", ".png", "image/png"),
        ("a.gif", b"GIF89a x", "image/gif", ".gif", "image/gif"),
        ("a.webp", b"RIFF\x10\x00\x00\x00WEBPVP8 ", "image/webp", ".webp", "image/webp"),
        ("a.ico", b"\x00\x00\x01\x00\x01\x00 x", "image/vnd.microsoft.icon", ".ico", "image/x-icon"),
        ("a.avif", b"\x00\x00\x00\x18ftypavif\x00\x00\x00\x00mif1miaf", "image/avif", ".avif", "image/avif"),
        ("a.avif", b"\x00\x00\x00\x18ftypmif1\x00\x00\x00\x00avifmiaf", "image/avif", ".avif", "image/avif"),
    ],
)
def test_real_images_are_stored_by_their_verified_type(
    client, filename, content, declared, stored_ext, stored_type
):
    login(client, "super@alder.dev")
    resp = _upload(client, filename=filename, content=content, content_type=declared)
    assert resp.status_code == 201, resp.text
    assert resp.json()["url"].endswith(stored_ext)
    assert resp.json()["content_type"] == stored_type


SVG = b'<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'
HTML = b"<!doctype html><script>alert(1)</script>"


@pytest.mark.parametrize(
    "filename, content, declared",
    [
        ("logo.svg", SVG, "image/svg+xml"),
        ("logo.png", SVG, "image/png"),
        ("page.png", HTML, "image/png"),
        ("photo.jpg", PNG, "image/jpeg"),  # a real image, but not the named type
        ("photo.png", PNG, "image/jpeg"),
        ("photo.png", PNG, "text/html"),
        ("clip.avif", b"\x00\x00\x00\x18ftypisom\x00\x00\x00\x00mp41isom", "image/avif"),
        ("sound.webp", b"RIFF\x10\x00\x00\x00WAVEfmt ", "image/webp"),
    ],
)
def test_other_content_is_refused_on_upload_and_replace(client, filename, content, declared):
    login(client, "super@alder.dev")
    _upload(client)
    row = client.get("/api/v1/media").json()[0]
    before = set(get_settings().media_path.glob("*"))

    file = {"file": (filename, content, declared)}
    assert client.post(UPLOADS, files=file).status_code == 400
    assert client.put(f"/api/v1/media/{row['id']}/replace", files=file).status_code == 400
    assert client.get("/api/v1/media").json() == [row]
    assert set(get_settings().media_path.glob("*")) == before
