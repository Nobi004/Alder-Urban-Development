"""Stock items, movements, adjustments: behaviour, audit trail, RBAC."""

import pytest

from app.ops.session import get_stock_db
from tests.conftest import audit_entries, login

ITEMS = "/api/v1/stock/items"
MOVEMENTS = "/api/v1/stock/movements"
ADJUSTMENTS = "/api/v1/stock/adjustments"
ITEM = {"sku": "CEM-1", "name": "Cement", "quantity": 10, "reorder_point": 5}


@pytest.fixture()
def stock(client, session_factory):
    """The test client with the stock tables on the per-test database."""

    def override():
        with session_factory() as db:
            yield db

    client.app.dependency_overrides[get_stock_db] = override
    return client


def _create(client):
    resp = client.post(ITEMS, json=ITEM)
    assert resp.status_code == 201, resp.text
    return resp.json()["id"]


def test_every_stock_write_is_audited(stock):
    login(stock, "super@alder.dev")
    item_id = _create(stock)
    assert stock.put(f"{ITEMS}/{item_id}", json={"name": "Grey cement"}).status_code == 200
    movement = {"item_id": item_id, "movement_type": "out", "quantity_change": -7}
    assert stock.post(MOVEMENTS, json=movement).json()["quantity_after"] == 3
    adjustment = {"item_id": item_id, "new_quantity": 4, "reason": "Recount"}
    assert stock.post(ADJUSTMENTS, json=adjustment).status_code == 201
    assert stock.get("/api/v1/stock/low-stock").json()[0]["quantity"] == 4
    assert stock.delete(f"{ITEMS}/{item_id}").status_code == 200

    entries = audit_entries(stock, entity_type="stock")
    assert {e["entity_id"] for e in entries} == {item_id}
    assert sorted(
        (e["action"], e["field_path"], e["new_value"])
        for e in entries
        if e["action"] == "update"
    ) == [("update", "name", "Grey cement"), ("update", "quantity", 3), ("update", "quantity", 4)]
    assert sum(e["action"] == "create" for e in entries) == 1
    assert sum(e["action"] == "delete" for e in entries) == 1


def test_unchanged_fields_are_not_audited(stock):
    login(stock, "super@alder.dev")
    item_id = _create(stock)
    stock.put(f"{ITEMS}/{item_id}", json={"name": ITEM["name"]})
    assert audit_entries(stock, entity_type="stock", action="update") == []


def test_duplicate_sku_is_409_and_not_audited(stock):
    login(stock, "super@alder.dev")
    _create(stock)
    assert stock.post(ITEMS, json=ITEM).status_code == 409
    assert len(audit_entries(stock, entity_type="stock")) == 1


def test_stock_rbac(stock):
    assert stock.get(ITEMS).status_code == 401
    login(stock, "stranger@alder.dev")
    assert stock.get(ITEMS).status_code == 403
    assert stock.post(ITEMS, json=ITEM).status_code == 403


@pytest.mark.parametrize("kind, change", [("out", 7), ("out", 0), ("in", -7), ("in", 0)])
def test_a_movement_against_its_own_direction_is_422(stock, kind, change):
    login(stock, "super@alder.dev")
    item_id = _create(stock)
    movement = {"item_id": item_id, "movement_type": kind, "quantity_change": change}
    assert stock.post(MOVEMENTS, json=movement).status_code == 422
    assert stock.get(f"{ITEMS}/{item_id}").json()["quantity"] == ITEM["quantity"]


def test_null_for_a_required_stock_field_is_422(stock):
    login(stock, "super@alder.dev")
    item_id = _create(stock)
    for field in ("sku", "name", "category", "unit", "quantity", "reorder_point"):
        assert stock.put(f"{ITEMS}/{item_id}", json={field: None}).status_code == 422
    assert stock.put(f"{ITEMS}/{item_id}", json={"description": None}).status_code == 200
