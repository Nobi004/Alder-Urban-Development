"""Public fields, null and conflict handling, atomic audit, file replacement."""

import inspect

import pytest
from sqlalchemy import select

from app.api.routes import ai
from app.db.models import AuditLog, Contact, ContentBlock, ContentVersion, User
from tests.conftest import PASSWORD, audit_entries, login
from tests.test_b6 import (
    CAREER_PAYLOAD,
    CAREERS,
    CONTACT,
    CONTACT_PATCH,
    LEGAL_PATCH,
    LEGAL_PRIVACY,
    NEWS,
    NEWS_PAYLOAD,
)
from tests.test_media import MEDIA, PNG, _media_dir, _upload

CONTENT = "/api/v1/content"
NAV = "/api/v1/nav"
SETTINGS = "/api/v1/settings/site"
USERS = "/api/v1/users"
SUPER = "super@alder.dev"
BLOCK = {"block_type": "hero", "locale": "en", "content": {"heading": "Hi"}}
NAV_ITEM = {"label_en": "Home", "label_ar": "الرئيسية", "href": "/"}


def _user_id(client, email) -> str:
    return next(u["id"] for u in client.get(USERS).json() if u["email"] == email)


# ------------------------------------------------------------- public fields


def test_public_responses_name_no_staff(client):
    login(client, SUPER)
    client.post(NEWS, json={**NEWS_PAYLOAD, "status": "published"})
    client.post(CAREERS, json={**CAREER_PAYLOAD, "status": "published"})
    client.post(CONTENT, json={**BLOCK, "status": "published"})
    client.post(NAV, json=NAV_ITEM)
    client.put(CONTACT, json=CONTACT_PATCH)
    client.put(LEGAL_PRIVACY, json=LEGAL_PATCH)
    client.put(SETTINGS, json={"logo_en": "x"})
    _upload(client)
    admin_id = _user_id(client, SUPER)
    assert admin_id not in client.get(SETTINGS).text

    client.cookies.clear()
    for url in (NEWS, CAREERS, CONTENT, NAV, CONTACT, LEGAL_PRIVACY, MEDIA):
        resp = client.get(url)
        assert resp.status_code == 200 and resp.json(), url
        assert admin_id not in resp.text, url
        assert "_by" not in resp.text, url


# -------------------------------------------------------------------- nulls


@pytest.mark.parametrize(
    "url, payload, fields",
    [
        (NEWS, NEWS_PAYLOAD, ["title_en", "title_ar", "slug", "body_en", "body_ar", "status"]),
        (CAREERS, CAREER_PAYLOAD, list(CAREER_PAYLOAD)),
        (CONTENT, BLOCK, ["block_type", "locale", "entity_id", "content", "status"]),
        (NAV, NAV_ITEM, [*NAV_ITEM, "sort_order", "is_visible", "is_external"]),
    ],
)
def test_null_for_a_required_field_is_422(client, url, payload, fields):
    login(client, SUPER)
    row_id = client.post(url, json=payload).json()["id"]
    for field in fields:
        resp = client.put(f"{url}/{row_id}", json={field: None})
        assert resp.status_code == 422, field
        assert resp.json()["detail"][0]["loc"] == ["body", field]


def test_null_is_422_for_users_contact_and_legal(client):
    login(client, SUPER)
    user_url = f"{USERS}/{_user_id(client, 'viewer@alder.dev')}"
    for field in ("name", "role", "is_active", "password"):
        assert client.put(user_url, json={field: None}).status_code == 422
    for field in ("address_en", "address_ar"):
        assert client.put(CONTACT, json={field: None}).status_code == 422
    for field in LEGAL_PATCH:
        assert client.put(LEGAL_PRIVACY, json={field: None}).status_code == 422
    assert client.get(CONTACT).status_code == 404


def test_optional_fields_still_take_null(client):
    login(client, SUPER)
    news = {**NEWS_PAYLOAD, "featured_image_url": "/media/a.png"}
    row_id = client.post(NEWS, json=news).json()["id"]
    resp = client.put(f"{NEWS}/{row_id}", json={"featured_image_url": None})
    assert resp.json()["news"]["featured_image_url"] is None
    client.put(CONTACT, json=CONTACT_PATCH)
    assert client.put(CONTACT, json={"phone": None}).json()["contact"]["phone"] is None


# ---------------------------------------------------------------- conflicts


def test_duplicate_scopes_in_one_request_are_422(client):
    login(client, SUPER)
    url = f"{USERS}/{_user_id(client, 'editor@alder.dev')}/scopes"
    before = client.get(url).json()
    grant = {"entity_type": "news", "sector": "", "can_edit": True}
    assert client.put(url, json=[grant, grant]).status_code == 422
    assert client.get(url).json() == before


def test_restoring_onto_a_taken_place_is_409(client):
    login(client, SUPER)
    block_id = client.post(CONTENT, json=BLOCK).json()["id"]
    client.put(f"{CONTENT}/{block_id}", json={"block_type": "intro"})  # v1 = hero
    client.post(CONTENT, json=BLOCK)  # another block is the hero now
    resp = client.post(f"{CONTENT}/{block_id}/versions/1/restore")
    assert resp.status_code == 409
    assert len(client.get(f"{CONTENT}/{block_id}/versions").json()["versions"]) == 1
    assert audit_entries(client, action="restore") == []


def test_versions_outlive_a_deleted_block(client, session_factory):
    login(client, SUPER)
    block_id = client.post(CONTENT, json=BLOCK).json()["id"]
    client.put(f"{CONTENT}/{block_id}", json={"content": {"heading": "Two"}})
    assert client.delete(f"{CONTENT}/{block_id}").status_code == 200
    with session_factory() as db:
        versions = db.scalars(
            select(ContentVersion).where(ContentVersion.content_block_id == block_id)
        ).all()
    assert [version.content for version in versions] == [{"heading": "Hi"}]


# ------------------------------------------------------------------ contact


def test_first_contact_save_with_only_addresses_is_kept(client):
    login(client, SUPER)
    addresses = {"address_en": "TBD", "address_ar": "TBD ar"}
    resp = client.put(CONTACT, json=addresses)
    assert set(resp.json()["updated_fields"]) == set(addresses)
    saved = client.get(CONTACT)
    assert saved.status_code == 200
    assert {key: saved.json()[key] for key in addresses} == addresses


def test_every_field_of_the_first_contact_save_is_audited(client):
    login(client, SUPER)
    client.put(CONTACT, json=CONTACT_PATCH)
    entries = audit_entries(client, entity_type="contact")
    assert [e["action"] for e in entries].count("create") == 1
    updates = {e["field_path"]: e["new_value"] for e in entries if e["action"] == "update"}
    assert updates == CONTACT_PATCH


def test_an_empty_payload_creates_the_contact_once(client, session_factory):
    login(client, SUPER)
    for _ in range(2):
        resp = client.put(CONTACT, json={})
        assert resp.status_code == 200
        assert resp.json()["updated_fields"] == []
    saved = client.get(CONTACT).json()
    assert (saved["address_en"], saved["address_ar"], saved["phone"]) == ("", "", None)
    with session_factory() as db:
        assert len(db.scalars(select(Contact)).all()) == 1
    assert len(audit_entries(client, entity_type="contact")) == 1


# -------------------------------------------------------------------- users


def test_password_hashes_stay_out_of_the_audit_log(client, session_factory):
    login(client, SUPER)
    user_id = _user_id(client, "viewer@alder.dev")
    client.put(f"{USERS}/{user_id}", json={"password": "a-new-password"})
    entries = audit_entries(client, entity_type="users", action="update")
    assert [(e["field_path"], e["old_value"], e["new_value"]) for e in entries] == [
        ("password", "<redacted>", "<redacted>")
    ]
    with session_factory() as db:
        assert "$2b$" not in str(
            [(row.old_value, row.new_value) for row in db.scalars(select(AuditLog))]
        )
        assert db.get(User, user_id).password_hash.startswith("$2b$")


def test_the_last_super_admin_cannot_lose_access(client):
    login(client, SUPER)
    me = f"{USERS}/{_user_id(client, SUPER)}"
    for change in ({"is_active": False}, {"role": "editor"}, {"role": "viewer", "name": "x"}):
        assert client.put(me, json=change).status_code == 400, change
    assert client.delete(me).status_code == 400
    assert client.get("/api/v1/auth/me").json()["role"] == "super_admin"
    assert audit_entries(client, entity_type="users") == []
    # Harmless edits, and repeating the current role, still work.
    assert client.put(me, json={"name": "Renamed", "role": "super_admin"}).status_code == 200


def test_an_inactive_super_admin_does_not_count_as_a_second_one(client):
    login(client, SUPER)
    second = client.post(
        USERS,
        json={"email": "two@alder.dev", "name": "Two", "role": "super_admin", "password": PASSWORD},
    ).json()["id"]
    me = f"{USERS}/{_user_id(client, SUPER)}"
    assert client.delete(f"{USERS}/{second}").status_code == 200
    assert client.put(me, json={"role": "editor"}).status_code == 400
    # With a second active one, handing over is allowed; deactivating yourself is not.
    assert client.put(f"{USERS}/{second}", json={"is_active": True}).status_code == 200
    assert client.put(me, json={"is_active": False}).status_code == 400
    assert client.put(me, json={"role": "editor"}).status_code == 200


# ------------------------------------------------------- audit with the write


def test_creations_are_audited_with_their_id(client):
    login(client, SUPER)
    block_id = client.post(CONTENT, json=BLOCK).json()["id"]
    _upload(client)
    media_id = client.get(MEDIA).json()[0]["id"]
    assert [e["entity_id"] for e in audit_entries(client, entity_type="content_blocks")] == [block_id]
    assert [e["entity_id"] for e in audit_entries(client, entity_type="media")] == [media_id]


def test_nothing_is_saved_when_the_audit_row_fails(client, session_factory, monkeypatch):
    login(client, SUPER)
    _upload(client)
    media = client.get(MEDIA).json()[0]
    files = set(_media_dir().iterdir())
    users = len(client.get(USERS).json())

    def broken(*_, **__):
        raise RuntimeError("audit is down")

    for module in ("users", "uploads", "media", "content"):
        monkeypatch.setattr(f"app.api.routes.{module}.log_action", broken)
    new_user = {"email": "n@alder.dev", "name": "N", "password": PASSWORD}
    file = {"file": ("new.png", PNG + b"2", "image/png")}
    for method, url, kwargs in (
        ("POST", USERS, {"json": new_user}),
        ("POST", "/api/v1/uploads", {"files": file}),
        ("PUT", f"{MEDIA}/{media['id']}/replace", {"files": file}),
        ("POST", CONTENT, {"json": BLOCK}),
    ):
        with pytest.raises(RuntimeError, match="audit is down"):
            client.request(method, url, **kwargs)

    assert len(client.get(USERS).json()) == users
    assert client.get(MEDIA).json() == [media]
    assert client.get(CONTENT).json() == []
    assert set(_media_dir().iterdir()) == files  # no stray and no lost file


def test_export_defuses_formulas(client):
    import csv
    import io

    login(client, SUPER)
    formula = '=HYPERLINK("https://example.com")'
    client.put(SETTINGS, json={"logo_en": formula, "logo_ar": "Plain - text"})
    client.put(CONTACT, json={"phone": "+000"})
    text = client.get("/api/v1/audit/export", headers={"user-agent": "@SUM(1)"}).text
    rows = list(csv.DictReader(io.StringIO(text)))
    values = {row["field_path"]: row["new_value"] for row in rows}
    assert values["logo_en"] == f"'{formula}"
    assert values["phone"] == "'+000"
    assert values["logo_ar"] == "Plain - text"
    assert not any(cell.startswith(("=", "+", "-", "@")) for row in rows for cell in row.values())


@pytest.mark.parametrize(
    ("typed", "cell"),
    [
        ("x;=1+1", "x;'=1+1"),
        (";=1", ";'=1"),
        ("x\t @A1", "x\t' @A1"),
        ("\t=1", "'\t'=1"),
        ("  =1", "'  =1"),
        ("a - b; c", "a - b; c"),
    ],
)
def test_formulas_after_another_separator_are_defused(typed, cell):
    from app.api.routes.audit import _csv_cell

    assert _csv_cell(typed) == cell


# ----------------------------------------------------------- media replacement


def test_a_restored_version_uses_the_replaced_file(client):
    login(client, SUPER)
    url = _upload(client).json()["url"]
    media_id = client.get(MEDIA).json()[0]["id"]
    block = client.post(
        CONTENT, json={"block_type": "intro", "locale": "en", "content": {"image": url, "lead": "Old"}}
    ).json()
    client.put(f"{CONTENT}/{block['id']}", json={"content": {"image": url, "lead": "New"}})
    for _ in range(2):  # the chain is followed to its end
        file = {"file": ("new.png", PNG, "image/png")}
        current = client.put(f"{MEDIA}/{media_id}/replace", files=file).json()["media"]["url"]

    resp = client.post(f"{CONTENT}/{block['id']}/versions/1/restore")
    assert resp.status_code == 200
    assert resp.json()["block"]["content"] == {"image": current, "lead": "Old"}


def test_replacing_a_file_moves_every_reference(client, session_factory):
    login(client, SUPER)
    url = _upload(client).json()["url"]
    media_id = client.get(MEDIA).json()[0]["id"]
    other = "/media/other.png"

    news = {**NEWS_PAYLOAD, "featured_image_url": url, "body_en": f"See {url} here"}
    news_id = client.post(NEWS, json=news).json()["id"]
    client.post(NEWS, json={**NEWS_PAYLOAD, "slug": "two", "featured_image_url": other})
    content = {"image": url, "gallery": [{"src": url}, {"src": other}], "heading": "Hi"}
    block_id = client.post(CONTENT, json={**BLOCK, "content": content}).json()["id"]
    client.put(SETTINGS, json={"favicon": url})

    file = {"file": ("new.jpeg", b"\xff\xd8\xff new", "image/jpeg")}
    resp = client.put(f"{MEDIA}/{media_id}/replace", files=file)
    assert resp.status_code == 200, resp.text
    new_url = resp.json()["media"]["url"]
    assert new_url != url and new_url.endswith(".jpg") and "?" not in new_url

    saved = client.get(f"{NEWS}/{news_id}").json()
    assert saved["featured_image_url"] == new_url
    assert saved["body_en"] == f"See {new_url} here"
    assert {n["featured_image_url"] for n in client.get(NEWS).json()} == {new_url, other}
    assert client.get(SETTINGS).json()["favicon"] == new_url
    with session_factory() as db:
        assert db.get(ContentBlock, block_id).content == {
            "image": new_url,
            "gallery": [{"src": new_url}, {"src": other}],
            "heading": "Hi",
        }

    moved = [
        (e["entity_type"], e["field_path"])
        for e in audit_entries(client, action="update", limit=200)
        if new_url in str(e["new_value"])
    ]
    assert sorted(moved) == [
        ("content_blocks", "content.gallery"),
        ("content_blocks", "content.image"),
        ("news", "body_en"),
        ("news", "featured_image_url"),
        ("site_settings", "favicon"),
    ]


def test_replacing_needs_the_media_grant(client):
    login(client, SUPER)
    _upload(client)
    media_id = client.get(MEDIA).json()[0]["id"]
    client.cookies.clear()
    login(client, "stranger@alder.dev")
    file = {"file": ("new.png", PNG, "image/png")}
    assert client.put(f"{MEDIA}/{media_id}/replace", files=file).status_code == 403


# ----------------------------------------------------------------------- ai


def test_ai_routes_do_not_block_the_event_loop():
    """Plain functions run in a thread; these wait for Groq and the database."""
    assert not any(inspect.iscoroutinefunction(route.endpoint) for route in ai.router.routes)
