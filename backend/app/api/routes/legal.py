"""Legal pages — privacy policy, terms of service, bilingual body."""

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..deps import get_client_context, require_scope
from ..schemas import (
    LegalOut,
    LegalPatch,
    LegalUpdateResponse,
    OkResponse,
)
from ...db.base import utcnow
from ...db.models import Legal, User
from ...db.session import get_db
from ...services.audit import log_action
from ...services.revalidate import notify_next_revalidate

router = APIRouter(prefix="/legal", tags=["legal"])

_LEGAL_PATHS = ["/en/legal", "/ar/legal"]

_PAGE_TYPES = ("privacy", "terms")


def _out(row: Legal) -> LegalOut:
    return LegalOut.model_validate(row)


def _get_or_404(db: Session, page_type: str) -> Legal:
    row = db.scalar(select(Legal).where(Legal.page_type == page_type))
    if row is None:
        raise HTTPException(status_code=404, detail="Legal page not found")
    return row


@router.get("/{page_type}", response_model=LegalOut)
def get_legal(
    page_type: str,
    db: Session = Depends(get_db),
) -> LegalOut:
    if page_type not in _PAGE_TYPES:
        raise HTTPException(status_code=404, detail="Legal page not found")
    return _out(_get_or_404(db, page_type))


@router.put("/{page_type}", response_model=LegalUpdateResponse)
def update_legal(
    page_type: str,
    payload: LegalPatch,
    request: Request,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("legal", "edit")),
) -> LegalUpdateResponse:
    if page_type not in _PAGE_TYPES:
        raise HTTPException(status_code=404, detail="Legal page not found")

    row = db.scalar(select(Legal).where(Legal.page_type == page_type))
    if row is None:
        row = Legal(
            page_type=page_type,
            title_en="",
            title_ar="",
            body_en="",
            body_ar="",
        )
        db.add(row)
        db.flush()

    changes = payload.model_dump(exclude_unset=True)

    if not changes:
        return LegalUpdateResponse(legal=_out(row), updated_fields=[])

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
            entity_type="legal",
            entity_id=row.id,
            action="update",
            field_path=field,
            old_value=old_value,
            new_value=new_value,
            ip_address=ip,
            user_agent=user_agent,
        )

    if updated_fields:
        row.updated_by = user.id
        row.updated_at = utcnow()
        db.commit()
        background.add_task(notify_next_revalidate, _LEGAL_PATHS)

    return LegalUpdateResponse(legal=_out(row), updated_fields=updated_fields)
