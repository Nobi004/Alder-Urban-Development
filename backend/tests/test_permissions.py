"""Draft visibility, the publish permission, status validation, scope grants."""

import pytest

from tests.conftest import audit_entries, login
from tests.test_b6 import CAREER_PAYLOAD, CAREERS, NEWS, NEWS_PAYLOAD

CONTENT = "/api/v1/content"
USERS = "/api/v1/users"
BLOCK_PAYLOAD = {"block_type": "hero", "locale": "en", "content": {"eyebrow": "x"}}

RESOURCES = [
    pytest.param(NEWS, NEWS_PAYLOAD, "news", id="news"),
    pytest.param(CAREERS, CAREER_PAYLOAD, "careers", id="careers"),
    pytest.param(CONTENT, BLOCK_PAYLOAD, "content_blocks", id="content"),
]


def _sign_out(client):
    client.cookies.clear()


def _create(client, url, payload, **overrides):
    resp = client.post(url, json={**payload, **overrides})
    assert resp.status_code == 201, resp.text
    return resp.json()["id"]


def _grant(client, email, entity_type, **flags):
    users = client.get(USERS).json()
    user_id = next(u["id"] for u in users if u["email"] == email)
    return client.post(
        f"{USERS}/{user_id}/scopes", json={"entity_type": entity_type, **flags}
    )


# --------------------------------------------------------- draft visibility


@pytest.mark.parametrize("url, payload, entity", RESOURCES)
def test_drafts_are_hidden_without_the_view_scope(client, url, payload, entity):
    login(client, "super@alder.dev")
    row_id = _create(client, url, payload)
    assert len(client.get(url).json()) == 1

    for email in (None, "stranger@alder.dev"):
        _sign_out(client)
        if email:
            login(client, email)
        assert client.get(url).json() == []
        assert client.get(url, params={"status": "draft"}).json() == []
        if url != CONTENT:  # content has no single-item route
            assert client.get(f"{url}/{row_id}").status_code == 404

    _sign_out(client)
    login(client, "editor@alder.dev")
    assert len(client.get(url).json()) == 1


@pytest.mark.parametrize("url, payload, entity", RESOURCES)
def test_published_rows_are_public(client, url, payload, entity):
    login(client, "super@alder.dev")
    row_id = _create(client, url, payload, status="published")
    _sign_out(client)
    assert [row["id"] for row in client.get(url).json()] == [row_id]
    if url != CONTENT:
        assert client.get(f"{url}/{row_id}").status_code == 200


# ------------------------------------------------------- publish permission


@pytest.mark.parametrize("url, payload, entity", RESOURCES)
def test_changing_status_needs_can_publish(client, url, payload, entity):
    login(client, "super@alder.dev")
    draft_id = _create(client, url, payload)
    assert _grant(
        client, "stranger@alder.dev", entity, can_edit=True
    ).status_code == 201

    _sign_out(client)
    login(client, "stranger@alder.dev")
    assert (
        client.put(f"{url}/{draft_id}", json={"status": "published"}).status_code == 403
    )
    assert client.post(url, json={**payload, "status": "published"}).status_code in (
        403,
        409,
    )
    assert client.get(url).json()[0]["status"] == "draft"
    # Sending the current status back is not a status change.
    assert client.put(f"{url}/{draft_id}", json={"status": "draft"}).status_code == 200

    _sign_out(client)
    login(client, "super@alder.dev")
    client.put(f"{url}/{draft_id}", json={"status": "published"})
    _sign_out(client)
    login(client, "stranger@alder.dev")
    assert client.put(f"{url}/{draft_id}", json={"status": "draft"}).status_code == 403


def test_creating_published_needs_can_publish(client):
    login(client, "super@alder.dev")
    _grant(client, "stranger@alder.dev", "news", can_edit=True)
    _sign_out(client)
    login(client, "stranger@alder.dev")
    resp = client.post(NEWS, json={**NEWS_PAYLOAD, "status": "published"})
    assert resp.status_code == 403
    assert client.get(NEWS).json() == []


def test_can_publish_is_enough_to_publish(client):
    login(client, "editor@alder.dev")  # seeded with edit + publish on news
    row_id = _create(client, NEWS, NEWS_PAYLOAD)
    resp = client.put(f"{NEWS}/{row_id}", json={"status": "published"})
    assert resp.status_code == 200, resp.text


def test_restoring_a_published_version_needs_can_publish(client):
    login(client, "super@alder.dev")
    block_id = _create(client, CONTENT, BLOCK_PAYLOAD, status="published")
    client.put(f"{CONTENT}/{block_id}", json={"status": "draft"})  # v1 = published
    _sign_out(client)
    login(client, "editor@alder.dev")  # edit only on content_blocks
    resp = client.post(f"{CONTENT}/{block_id}/versions/1/restore")
    assert resp.status_code == 403


def test_news_unpublish_is_audited_as_unpublish(client):
    login(client, "super@alder.dev")
    row_id = _create(client, NEWS, NEWS_PAYLOAD, status="published")
    client.put(f"{NEWS}/{row_id}", json={"status": "draft"})
    assert len(audit_entries(client, entity_type="news", action="unpublish")) == 1


# --------------------------------------------------------- status and grants


@pytest.mark.parametrize("url, payload, entity", RESOURCES)
def test_unknown_status_is_422(client, url, payload, entity):
    login(client, "super@alder.dev")
    assert client.post(url, json={**payload, "status": "banana"}).status_code == 422
    row_id = _create(client, url, payload)
    assert client.put(f"{url}/{row_id}", json={"status": "banana"}).status_code == 422


@pytest.mark.parametrize("entity", ["news", "careers", "contact", "legal", "stock"])
def test_every_content_type_can_be_granted(client, entity):
    login(client, "super@alder.dev")
    resp = _grant(client, "stranger@alder.dev", entity, can_edit=True)
    assert resp.status_code == 201, resp.text


def test_granted_editor_can_edit(client):
    login(client, "super@alder.dev")
    _grant(client, "stranger@alder.dev", "careers", can_edit=True)
    _sign_out(client)
    login(client, "stranger@alder.dev")
    assert client.post(CAREERS, json=CAREER_PAYLOAD).status_code == 201
