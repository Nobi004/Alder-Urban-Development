"""Navigation items — the primary menu, edited in both languages.

GET lists everything ordered for rendering; POST/PUT/DELETE audit every
field change like site settings do. Deleting a parent promotes its children
to top level (the FK is ON DELETE SET NULL, matching the model).
"""

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..deps import get_client_context, require_scope
from ..schemas import (
    NavItemCreate,
    NavItemOut,
    NavItemPatch,
    NavItemUpdateResponse,
    OkResponse,
)
from ...db.base import utcnow
from ...db.models import NavItem, User
from ...db.session import get_db
from ...services.audit import log_action
from ...services.revalidate import notify_next_revalidate

router = APIRouter(prefix="/nav", tags=["nav"])

# Navigation appears on every public page — any change busts both locales.
_PUBLIC_PATHS = ["/en", "/ar"]

# Fields whose change is worth its own audit row (mirrors the model).
_FIELDS = (
    "label_en",
    "label_ar",
    "href",
    "sort_order",
    "is_visible",
    "is_external",
    "parent_id",
)


def _out(row: NavItem) -> NavItemOut:
    return NavItemOut.model_validate(row)


def _dump(row: NavItem) -> dict:
    return {field: getattr(row, field) for field in (*_FIELDS, "id")}


def _get_or_404(db: Session, item_id: str) -> NavItem:
    row = db.get(NavItem, item_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Navigation item not found")
    return row


@router.get("", response_model=list[NavItemOut])
def list_nav(
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("nav", "view")),
) -> list[NavItemOut]:
    rows = db.scalars(
        select(NavItem).order_by(NavItem.sort_order, NavItem.label_en)
    ).all()
    return [_out(row) for row in rows]


@router.post("", response_model=NavItemOut, status_code=201)
def create_nav(
    payload: NavItemCreate,
    request: Request,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("nav", "edit")),
) -> NavItemOut:
    row = NavItem(**payload.model_dump())
    db.add(row)
    db.flush()  # assign the id before the audit row references it

    ip, user_agent = get_client_context(request)
    log_action(
        db,
        actor_id=user.id,
        actor_email=user.email,
        entity_type="nav",
        entity_id=row.id,
        action="create",
        new_value=_dump(row),
        ip_address=ip,
        user_agent=user_agent,
    )
    db.commit()
    background.add_task(notify_next_revalidate, _PUBLIC_PATHS)
    return _out(row)


@router.put("/{item_id}", response_model=NavItemUpdateResponse)
def update_nav(
    item_id: str,
    payload: NavItemPatch,
    request: Request,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("nav", "edit")),
) -> NavItemUpdateResponse:
    row = _get_or_404(db, item_id)
    changes = payload.model_dump(exclude_unset=True)

    if not changes:
        return NavItemUpdateResponse(item=_out(row), updated_fields=[])

    ip, user_agent = get_client_context(request)
    updated_fields: list[str] = []
    for field, new_value in changes.items():
        old_value = getattr(row, field)
        if old_value == new_value:
            continue
        setattr(row, field, new_value)
        updated_fields.append(field)
        log_action(
            db,
            actor_id=user.id,
            actor_email=user.email,
            entity_type="nav",
            entity_id=row.id,
            action="update",
            field_path=field,
            old_value=old_value,
            new_value=new_value,
            ip_address=ip,
            user_agent=user_agent,
        )

    if updated_fields:
        row.updated_at = utcnow()
        db.commit()
        background.add_task(notify_next_revalidate, _PUBLIC_PATHS)

    return NavItemUpdateResponse(item=_out(row), updated_fields=updated_fields)


@router.delete("/{item_id}", response_model=OkResponse)
def delete_nav(
    item_id: str,
    request: Request,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("nav", "delete")),
) -> OkResponse:
    row = _get_or_404(db, item_id)
    snapshot = _dump(row)
    ip, user_agent = get_client_context(request)

    # Promote children before the parent goes. The FK says ON DELETE SET
    # NULL, but SQLite does not enforce foreign keys without an explicit
    # PRAGMA — doing it in the application works identically on both
    # engines and leaves an audit trail on each promoted child.
    children = db.scalars(select(NavItem).where(NavItem.parent_id == row.id)).all()
    for child in children:
        old_parent = child.parent_id
        child.parent_id = None
        child.updated_at = utcnow()
        log_action(
            db,
            actor_id=user.id,
            actor_email=user.email,
            entity_type="nav",
            entity_id=child.id,
            action="update",
            field_path="parent_id",
            old_value=old_parent,
            new_value=None,
            ip_address=ip,
            user_agent=user_agent,
        )

    log_action(
        db,
        actor_id=user.id,
        actor_email=user.email,
        entity_type="nav",
        entity_id=row.id,
        action="delete",
        old_value=snapshot,
        ip_address=ip,
        user_agent=user_agent,
    )
    db.delete(row)
    db.commit()
    background.add_task(notify_next_revalidate, _PUBLIC_PATHS)
    return OkResponse()
