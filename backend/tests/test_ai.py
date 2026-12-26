"""AI routes with Groq stubbed out: key storage, assist, QA, audit, RBAC."""

import pytest

from app.ai.client import GroqClient
from app.db.models import SiteSetting
from tests.conftest import audit_entries, login

SETTINGS = "/api/v1/ai/settings"
ASSIST = "/api/v1/ai/assist"
QA = "/api/v1/ai/qa"

ASSIST_PAYLOAD = {
    "block_type": "news",
    "locale": "en",
    "current_content": "Old text",
    "instruction": "Shorten",
}
QA_PAYLOAD = {"block_type": "news", "en_content": "Hello", "ar_content": "مرحبا"}


@pytest.fixture(autouse=True)
def groq(monkeypatch):
    monkeypatch.setattr(GroqClient, "chat_completion", lambda self, **_: "New text")


def test_key_is_stored_encrypted_and_can_be_cleared(client, session_factory):
    login(client, "super@alder.dev")
    assert client.post(SETTINGS, json={"api_key": "gsk-test"}).status_code == 200
    with session_factory() as db:
        stored = db.query(SiteSetting).one().ai_api_key_encrypted
    assert stored and "gsk-test" not in stored
    providers = client.get("/api/v1/ai/providers").json()["providers"]
    assert providers[0]["status"] == "configured"

    assert client.delete(SETTINGS).status_code == 200
    with session_factory() as db:
        assert db.query(SiteSetting).one().ai_api_key_encrypted is None

    entries = audit_entries(client, entity_type="users")
    assert {e["action"] for e in entries} == {"update", "delete"}
    assert "gsk-test" not in str(entries)


def test_key_is_not_accepted_in_the_url(client):
    login(client, "super@alder.dev")
    assert client.post(SETTINGS, params={"api_key": "gsk-test"}).status_code == 422


def test_assist_returns_text_and_is_audited(client):
    login(client, "super@alder.dev")
    client.post(SETTINGS, json={"api_key": "gsk-test"})
    resp = client.post(ASSIST, json=ASSIST_PAYLOAD)
    assert resp.status_code == 200, resp.text
    assert resp.json() == {"result": "New text"}
    assert len(audit_entries(client, entity_type="ai_assist")) == 1


def test_qa_returns_report_and_is_audited(client):
    login(client, "super@alder.dev")
    client.post(SETTINGS, json={"api_key": "gsk-test"})
    resp = client.post(QA, json=QA_PAYLOAD)
    assert resp.status_code == 200, resp.text
    assert resp.json() == {"result": "New text"}
    assert len(audit_entries(client, entity_type="ai_qa")) == 1


def test_assist_without_a_key_is_400(client):
    login(client, "super@alder.dev")
    assert client.post(ASSIST, json=ASSIST_PAYLOAD).status_code == 400


def test_ai_rbac(client):
    assert client.post(ASSIST, json=ASSIST_PAYLOAD).status_code == 401
    login(client, "stranger@alder.dev")
    assert client.post(ASSIST, json=ASSIST_PAYLOAD).status_code == 403
    assert client.post(QA, json=QA_PAYLOAD).status_code == 403
    assert client.post(SETTINGS, json={"api_key": "x"}).status_code == 403
    assert client.delete(SETTINGS).status_code == 403
