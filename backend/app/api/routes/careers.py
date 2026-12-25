"""Careers / job openings with bilingual description and requirements."""

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..deps import can_view_drafts, ensure_can_publish, get_client_context, require_scope
from ..schemas import (
    CareerCreate,
    CareerOut,
    CareerPatch,
    CareerUpdateResponse,
    OkResponse,
)
from ...db.base import utcnow
from ...db.models import Career, User
from ...db.session import get_db
from ...services.audit import log_action
from ...services.revalidate import notify_next_revalidate

router = APIRouter(prefix="/careers", tags=["careers"])

_CAREERS_PATHS = ["/en/careers", "/ar/careers"]


def _out(row: Career) -> CareerOut:
    return CareerOut.model_validate(row)


def _get_or_404(db: Session, career_id: str) -> Career:
    row = db.get(Career, career_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Career opening not found")
    return row


@router.get("", response_model=list[CareerOut])
def list_careers(
    db: Session = Depends(get_db),
    drafts: bool = Depends(can_view_drafts("careers")),
) -> list[CareerOut]:
    query = select(Career).order_by(Career.created_at.desc())
    if not drafts:
        query = query.where(Career.status == "published")
    rows = db.scalars(query).all()
    return [_out(row) for row in rows]


@router.post("", response_model=CareerOut, status_code=201)
def create_career(
    payload: CareerCreate,
    request: Request,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("careers", "edit")),
) -> CareerOut:
    if payload.status == "published":
        ensure_can_publish(db, user, "careers")
    row = Career(**payload.model_dump())
    db.add(row)
    db.flush()

    ip, user_agent = get_client_context(request)
    log_action(
        db,
        actor_id=user.id,
        actor_email=user.email,
        entity_type="careers",
        entity_id=row.id,
        action="create",
        new_value={"title": row.title, "department": row.department, "status": row.status},
        ip_address=ip,
        user_agent=user_agent,
    )
    db.commit()
    db.refresh(row)
    background.add_task(notify_next_revalidate, _CAREERS_PATHS)
    return _out(row)


@router.get("/{career_id}", response_model=CareerOut)
def get_career(
    career_id: str,
    db: Session = Depends(get_db),
    drafts: bool = Depends(can_view_drafts("careers")),
) -> CareerOut:
    row = _get_or_404(db, career_id)
    if row.status != "published" and not drafts:
        raise HTTPException(status_code=404, detail="Career opening not found")
    return _out(row)


@router.put("/{career_id}", response_model=CareerUpdateResponse)
def update_career(
    career_id: str,
    payload: CareerPatch,
    request: Request,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("careers", "edit")),
) -> CareerUpdateResponse:
    row = _get_or_404(db, career_id)
    changes = payload.model_dump(exclude_unset=True)
    if changes.get("status", row.status) != row.status:
        ensure_can_publish(db, user, "careers")

    if not changes:
        return CareerUpdateResponse(career=_out(row), updated_fields=[])

    ip, user_agent = get_client_context(request)
    updated_fields: list[str] = []
    was_published = row.status == "published"
    for field, new_value in changes.items():
        old_value = getattr(row, field)
        if old_value == new_value:
            continue
        setattr(row, field, new_value)
        updated_fields.append(field)
        if field == "status":
            action = "publish" if new_value == "published" else "unpublish"
        else:
            action = "update"
        log_action(
            db,
            actor_id=user.id,
            actor_email=user.email,
            entity_type="careers",
            entity_id=row.id,
            action=action,
            field_path=field,
            old_value=old_value,
            new_value=new_value,
            ip_address=ip,
            user_agent=user_agent,
        )

    if updated_fields:
        row.updated_at = utcnow()
        db.commit()

    now_published = row.status == "published"
    if updated_fields and (was_published or now_published):
        background.add_task(notify_next_revalidate, _CAREERS_PATHS)

    return CareerUpdateResponse(career=_out(row), updated_fields=updated_fields)


@router.delete("/{career_id}", response_model=OkResponse)
def delete_career(
    career_id: str,
    request: Request,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("careers", "delete")),
) -> OkResponse:
    row = _get_or_404(db, career_id)
    was_published = row.status == "published"

    ip, user_agent = get_client_context(request)
    log_action(
        db,
        actor_id=user.id,
        actor_email=user.email,
        entity_type="careers",
        entity_id=row.id,
        action="delete",
        old_value={"title": row.title},
        ip_address=ip,
        user_agent=user_agent,
    )
    db.delete(row)
    db.commit()
    if was_published:
        background.add_task(notify_next_revalidate, _CAREERS_PATHS)
    return OkResponse()
