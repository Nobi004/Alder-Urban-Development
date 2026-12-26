"""Stock management routes (B9).

Uses the separate alder_ops database for inventory management.

Routes:
- GET/POST /api/v1/stock/items
- GET/PUT/DELETE /api/v1/stock/items/{id}
- GET/POST /api/v1/stock/movements
- POST /api/v1/stock/adjustments
- GET /api/v1/stock/low-stock
"""

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request
from sqlalchemy import select, func
from sqlalchemy.orm import Session

from ..deps import get_client_context, require_scope
from ...db.models import User
from ...db.session import get_db
from ...ops.session import get_stock_db, init_stock_db
from ...ops.models import StockItem, StockLocation, StockMovement, StockAdjustment
from ..schemas import (
    StockItemCreate,
    StockItemPatch,
    StockItemOut,
    StockMovementCreate,
    StockMovementOut,
    StockAdjustmentCreate,
    StockAdjustmentOut,
    StockLowStockOut,
)
from ...services.audit import log_action

router = APIRouter(prefix="/stock", tags=["stock"])


def _audit_and_commit(
    request: Request,
    stock_db: Session,
    audit_db: Session,
    user: User,
    entity_id: str,
    entries: list[dict],
) -> None:
    """Commit a stock change together with its audit rows.

    The two live in separate sessions (separate databases on SQLite), so one
    transaction cannot cover both. Flushing both first means a rejected row on
    either side aborts before anything is committed.
    """
    ip, user_agent = get_client_context(request)
    for entry in entries:
        log_action(
            audit_db,
            actor_id=user.id,
            actor_email=user.email,
            entity_type="stock",
            entity_id=entity_id,
            ip_address=ip,
            user_agent=user_agent,
            **entry,
        )
    stock_db.flush()
    audit_db.flush()
    stock_db.commit()
    audit_db.commit()


def _ensure_location(db: Session, location_id: str | None) -> None:
    """Validate that a location exists if provided."""
    if location_id is not None:
        loc = db.get(StockLocation, location_id)
        if loc is None:
            raise HTTPException(
                status_code=404, detail=f"Location {location_id} not found"
            )


@router.post("/items", response_model=StockItemOut, status_code=201)
def create_stock_item(
    payload: StockItemCreate,
    request: Request,
    db: Session = Depends(get_stock_db),
    audit_db: Session = Depends(get_db),
    user: User = Depends(require_scope("stock", "edit")),
) -> StockItemOut:
    _ensure_location(db, payload.location_id)

    existing = db.scalar(select(StockItem).where(StockItem.sku == payload.sku))
    if existing is not None:
        raise HTTPException(status_code=409, detail="SKU already exists")

    item = StockItem(**payload.model_dump())
    db.add(item)
    db.flush()
    _audit_and_commit(
        request, db, audit_db, user, item.id,
        [{"action": "create", "new_value": payload.model_dump()}],
    )
    db.refresh(item)
    return item


@router.get("/items", response_model=list[StockItemOut])
def list_stock_items(
    db: Session = Depends(get_stock_db),
    user: User = Depends(require_scope("stock", "view")),
) -> list[StockItemOut]:
    rows = db.scalars(select(StockItem).order_by(StockItem.sku)).all()
    return rows


@router.get("/items/{item_id}", response_model=StockItemOut)
def get_stock_item(
    item_id: str,
    db: Session = Depends(get_stock_db),
    user: User = Depends(require_scope("stock", "view")),
) -> StockItemOut:
    item = db.get(StockItem, item_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Stock item not found")
    return item


@router.put("/items/{item_id}", response_model=StockItemOut)
def update_stock_item(
    item_id: str,
    payload: StockItemPatch,
    request: Request,
    db: Session = Depends(get_stock_db),
    audit_db: Session = Depends(get_db),
    user: User = Depends(require_scope("stock", "edit")),
) -> StockItemOut:
    item = db.get(StockItem, item_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Stock item not found")

    changes = payload.model_dump(exclude_unset=True)
    if "sku" in changes and changes["sku"] != item.sku:
        existing = db.scalar(select(StockItem).where(StockItem.sku == changes["sku"]))
        if existing is not None:
            raise HTTPException(status_code=409, detail="SKU already exists")

    entries = []
    for field, value in changes.items():
        old_value = getattr(item, field)
        if old_value == value:
            continue
        setattr(item, field, value)
        entries.append(
            {
                "action": "update",
                "field_path": field,
                "old_value": old_value,
                "new_value": value,
            }
        )

    _audit_and_commit(request, db, audit_db, user, item.id, entries)
    db.refresh(item)
    return item


@router.delete("/items/{item_id}")
def delete_stock_item(
    item_id: str,
    request: Request,
    db: Session = Depends(get_stock_db),
    audit_db: Session = Depends(get_db),
    user: User = Depends(require_scope("stock", "delete")),
) -> dict:
    item = db.get(StockItem, item_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Stock item not found")

    snapshot = {"sku": item.sku, "name": item.name, "quantity": item.quantity}
    db.delete(item)
    _audit_and_commit(
        request, db, audit_db, user, item_id,
        [{"action": "delete", "old_value": snapshot}],
    )
    return {"ok": True}


@router.post("/movements", response_model=StockMovementOut, status_code=201)
def record_movement(
    payload: StockMovementCreate,
    request: Request,
    db: Session = Depends(get_stock_db),
    audit_db: Session = Depends(get_db),
    user: User = Depends(require_scope("stock", "edit")),
) -> StockMovementOut:
    item = db.get(StockItem, payload.item_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Stock item not found")

    if payload.movement_type not in ("in", "out", "adjustment"):
        raise HTTPException(
            status_code=422,
            detail="Invalid movement type. Must be 'in', 'out', or 'adjustment'.",
        )

    # quantity_change is signed, so "out" with +7 would add stock.
    if (payload.movement_type == "in" and payload.quantity_change <= 0) or (
        payload.movement_type == "out" and payload.quantity_change >= 0
    ):
        raise HTTPException(
            status_code=422,
            detail="quantity_change must be positive for 'in' and negative for 'out'.",
        )

    quantity_before = item.quantity
    quantity_after = quantity_before + payload.quantity_change
    item.quantity = quantity_after

    movement = StockMovement(
        item_id=payload.item_id,
        movement_type=payload.movement_type,
        quantity_change=payload.quantity_change,
        quantity_before=quantity_before,
        quantity_after=quantity_after,
        reason=payload.reason,
        reference=payload.reference,
        user_id=user.id,
        user_email=user.email,
    )
    db.add(movement)
    _audit_and_commit(
        request, db, audit_db, user, item.id,
        [
            {
                "action": "update",
                "field_path": "quantity",
                "old_value": quantity_before,
                "new_value": quantity_after,
            }
        ],
    )
    db.refresh(movement)
    return movement


@router.get("/movements", response_model=list[StockMovementOut])
def list_movements(
    db: Session = Depends(get_stock_db),
    user: User = Depends(require_scope("stock", "view")),
    item_id: str | None = None,
) -> list[StockMovementOut]:
    query = select(StockMovement).order_by(StockMovement.created_at.desc())
    if item_id:
        query = query.where(StockMovement.item_id == item_id)
    rows = db.scalars(query).all()
    return rows


@router.post("/adjustments", response_model=StockAdjustmentOut, status_code=201)
def adjust_stock(
    payload: StockAdjustmentCreate,
    request: Request,
    db: Session = Depends(get_stock_db),
    audit_db: Session = Depends(get_db),
    user: User = Depends(require_scope("stock", "edit")),
) -> StockAdjustmentOut:
    item = db.get(StockItem, payload.item_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Stock item not found")

    old_quantity = item.quantity
    item.quantity = payload.new_quantity

    adjustment = StockAdjustment(
        item_id=payload.item_id,
        old_quantity=old_quantity,
        new_quantity=payload.new_quantity,
        reason=payload.reason,
        user_id=user.id,
        user_email=user.email,
    )
    db.add(adjustment)
    _audit_and_commit(
        request, db, audit_db, user, item.id,
        [
            {
                "action": "update",
                "field_path": "quantity",
                "old_value": old_quantity,
                "new_value": payload.new_quantity,
            }
        ],
    )
    db.refresh(adjustment)
    return adjustment


@router.get("/low-stock", response_model=list[StockLowStockOut])
def low_stock(
    db: Session = Depends(get_stock_db),
    user: User = Depends(require_scope("stock", "view")),
) -> list[StockLowStockOut]:
    rows = db.scalars(
        select(StockItem).where(
            StockItem.quantity <= StockItem.reorder_point
        )
    ).all()
    return rows


# Initialize stock DB on first request
_init_done = False


def _ensure_stock_db():
    global _init_done
    if not _init_done:
        init_stock_db()
        _init_done = True


# Ensure tables exist on first request
@router.on_event("startup")
def _startup():
    _ensure_stock_db()
