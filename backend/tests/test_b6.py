"""News, careers, contact, legal — CRUD, RBAC, audit, publish lifecycle."""

from tests.conftest import audit_entries, login

NEWS = "/api/v1/news"
CAREERS = "/api/v1/careers"
CONTACT = "/api/v1/contact"
LEGAL_PRIVACY = "/api/v1/legal/privacy"
LEGAL_TERMS = "/api/v1/legal/terms"

NEWS_PAYLOAD = {
    "title_en": "Alder launches new project",
    "title_ar": "ألدر تطلق مشروعًا جديدًا",
    "slug": "alder-launches-new-project",
    "body_en": "We are excited to announce our latest development.",
    "body_ar": "يسعدنا الإعلان عن أحدث مشاريعنا التطويرية.",
    "status": "draft",
}

CAREER_PAYLOAD = {
    "title": "Project Manager",
    "department": "Development",
    "location": "Dubai",
    "description_en": "Lead our development projects.",
    "description_ar": "قيادة مشاريع التطوير لدينا.",
    "requirements_en": "5+ years experience.",
    "requirements_ar": "خبرة 5 سنوات فأكثر.",
    "status": "draft",
}

CONTACT_PATCH = {
    "address_en": "123 Main Street, Dubai",
    "address_ar": "123 شارع الرئيسي، دبي",
    "phone": "+971 4 123 4567",
    "email": "info@alder.example",
    "map_url": "https://maps.example.com",
}

LEGAL_PATCH = {
    "title_en": "Privacy Policy",
    "title_ar": "سياسة الخصوصية",
    "body_en": "Your privacy matters to us.",
    "body_ar": "خصوصيتك تهمنا.",
}


# ---------------------------------------------------------------- news


def test_create_and_list_news(client):
    login(client, "super@alder.dev")
    resp = client.post(NEWS, json=NEWS_PAYLOAD)
    assert resp.status_code == 201, resp.text
    body = resp.json()
    assert body["title_en"] == NEWS_PAYLOAD["title_en"]
    assert body["slug"] == NEWS_PAYLOAD["slug"]
    assert body["status"] == "draft"
    assert body["published_at"] is None

    news = client.get(NEWS).json()
    assert len(news) == 1
    assert news[0]["id"] == body["id"]

    entries = audit_entries(client, entity_type="news", action="create")
    assert len(entries) == 1
    assert entries[0]["new_value"]["slug"] == NEWS_PAYLOAD["slug"]


def test_create_news_duplicate_slug(client):
    login(client, "super@alder.dev")
    client.post(NEWS, json=NEWS_PAYLOAD)
    resp = client.post(NEWS, json=NEWS_PAYLOAD)
    assert resp.status_code == 409


def test_publish_news(client):
    login(client, "super@alder.dev")
    resp = client.post(NEWS, json=NEWS_PAYLOAD)
    news_id = resp.json()["id"]

    resp = client.put(f"{NEWS}/{news_id}", json={"status": "published"})
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["news"]["status"] == "published"
    assert body["news"]["published_at"] is not None
    assert "status" in body["updated_fields"]

    publish_entries = audit_entries(client, entity_type="news", action="publish")
    assert len(publish_entries) == 1


def test_update_news_audits_each_field(client):
    login(client, "super@alder.dev")
    resp = client.post(NEWS, json=NEWS_PAYLOAD)
    news_id = resp.json()["id"]

    resp = client.put(
        f"{NEWS}/{news_id}",
        json={"title_en": "Updated title", "body_en": "Updated body"},
    )
    assert resp.status_code == 200
    assert set(resp.json()["updated_fields"]) == {"title_en", "body_en"}

    entries = audit_entries(client, entity_type="news", action="update")
    by_field = {e["field_path"]: e for e in entries}
    assert by_field["title_en"]["old_value"] == NEWS_PAYLOAD["title_en"]
    assert by_field["title_en"]["new_value"] == "Updated title"
    assert by_field["body_en"]["old_value"] == NEWS_PAYLOAD["body_en"]
    assert by_field["body_en"]["new_value"] == "Updated body"


def test_delete_news(client):
    login(client, "super@alder.dev")
    resp = client.post(NEWS, json=NEWS_PAYLOAD)
    news_id = resp.json()["id"]

    assert client.delete(f"{NEWS}/{news_id}").status_code == 200
    assert client.get(NEWS).json() == []

    entries = audit_entries(client, entity_type="news", action="delete")
    assert len(entries) == 1


def test_news_rbac(client):
    assert client.get(NEWS).status_code == 200  # GET is public
    assert client.post(NEWS, json=NEWS_PAYLOAD).status_code == 401

    login(client, "stranger@alder.dev")
    assert client.post(NEWS, json=NEWS_PAYLOAD).status_code == 403


# --------------------------------------------------------------- careers


def test_create_and_list_careers(client):
    login(client, "super@alder.dev")
    resp = client.post(CAREERS, json=CAREER_PAYLOAD)
    assert resp.status_code == 201, resp.text
    body = resp.json()
    assert body["title"] == CAREER_PAYLOAD["title"]
    assert body["department"] == CAREER_PAYLOAD["department"]

    careers = client.get(CAREERS).json()
    assert len(careers) == 1
    assert careers[0]["id"] == body["id"]

    entries = audit_entries(client, entity_type="careers", action="create")
    assert len(entries) == 1


def test_publish_career(client):
    login(client, "super@alder.dev")
    resp = client.post(CAREERS, json=CAREER_PAYLOAD)
    career_id = resp.json()["id"]

    resp = client.put(f"{CAREERS}/{career_id}", json={"status": "published"})
    assert resp.status_code == 200
    assert resp.json()["career"]["status"] == "published"

    publish_entries = audit_entries(client, entity_type="careers", action="publish")
    assert len(publish_entries) == 1


def test_delete_career(client):
    login(client, "super@alder.dev")
    resp = client.post(CAREERS, json=CAREER_PAYLOAD)
    career_id = resp.json()["id"]

    assert client.delete(f"{CAREERS}/{career_id}").status_code == 200
    assert client.get(CAREERS).json() == []

    entries = audit_entries(client, entity_type="careers", action="delete")
    assert len(entries) == 1


# ---------------------------------------------------------------- contact


def test_contact_get_before_configured(client):
    assert client.get(CONTACT).status_code == 404


def test_contact_create_and_update(client):
    login(client, "super@alder.dev")
    resp = client.put(CONTACT, json=CONTACT_PATCH)
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["contact"]["address_en"] == CONTACT_PATCH["address_en"]
    assert body["contact"]["address_ar"] == CONTACT_PATCH["address_ar"]
    assert body["contact"]["phone"] == CONTACT_PATCH["phone"]
    assert body["contact"]["email"] == CONTACT_PATCH["email"]

    contact = client.get(CONTACT).json()
    assert contact["address_en"] == CONTACT_PATCH["address_en"]

    entries = audit_entries(client, entity_type="contact", action="update")
    assert len(entries) >= 1


def test_contact_partial_update(client):
    login(client, "super@alder.dev")
    client.put(CONTACT, json=CONTACT_PATCH)

    resp = client.put(CONTACT, json={"phone": "+971 4 999 9999"})
    assert resp.status_code == 200
    assert resp.json()["updated_fields"] == ["phone"]

    contact = client.get(CONTACT).json()
    assert contact["phone"] == "+971 4 999 9999"
    assert contact["address_en"] == CONTACT_PATCH["address_en"]  # unchanged


# ---------------------------------------------------------------- legal


def test_legal_get_and_update(client):
    login(client, "super@alder.dev")
    assert client.get(LEGAL_PRIVACY).status_code == 404

    resp = client.put(LEGAL_PRIVACY, json=LEGAL_PATCH)
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["legal"]["page_type"] == "privacy"
    assert body["legal"]["title_en"] == LEGAL_PATCH["title_en"]
    assert body["legal"]["body_en"] == LEGAL_PATCH["body_en"]

    legal = client.get(LEGAL_PRIVACY).json()
    assert legal["title_ar"] == LEGAL_PATCH["title_ar"]

    entries = audit_entries(client, entity_type="legal", action="update")
    assert len(entries) >= 1


def test_legal_terms(client):
    login(client, "super@alder.dev")
    terms_patch = {
        "title_en": "Terms of Service",
        "title_ar": "شروط الخدمة",
        "body_en": "By using our site you agree to these terms.",
        "body_ar": "باستخدام موقعك أنت توافق على هذه الشروط.",
    }
    resp = client.put(LEGAL_TERMS, json=terms_patch)
    assert resp.status_code == 200
    assert resp.json()["legal"]["page_type"] == "terms"

    # Privacy is a separate page — create it independently
    resp = client.put(LEGAL_PRIVACY, json=LEGAL_PATCH)
    assert resp.status_code == 200
    privacy = client.get(LEGAL_PRIVACY).json()
    assert privacy["title_en"] == LEGAL_PATCH["title_en"]


# ---------------------------------------------------------------- RBAC shared


def test_b6_rbac_super_admin_only(client):
    login(client, "stranger@alder.dev")
    assert client.post(NEWS, json=NEWS_PAYLOAD).status_code == 403
    assert client.post(CAREERS, json=CAREER_PAYLOAD).status_code == 403
    assert client.put(CONTACT, json=CONTACT_PATCH).status_code == 403
    assert client.put(LEGAL_PRIVACY, json=LEGAL_PATCH).status_code == 403

    client.post("/api/v1/auth/logout")
    login(client, "viewer@alder.dev")
    assert client.post(NEWS, json=NEWS_PAYLOAD).status_code == 403
