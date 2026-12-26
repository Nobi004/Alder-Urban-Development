"""Contact info — singleton row with bilingual address."""

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..deps import get_client_context, require_scope
from ..schemas import (
    ContactOut,
    ContactPatch,
    ContactUpdateResponse,
    OkResponse,
)
from ...db.base import utcnow
from ...db.models import Contact, User
from ...db.session import get_db
from ...services.audit import log_action
from ...services.revalidate import notify_next_revalidate

router = APIRouter(prefix="/contact", tags=["contact"])

_CONTACT_PATHS = ["/en/contact", "/ar/contact"]


def _out(row: Contact) -> ContactOut:
    return ContactOut.model_validate(row)


def _load(db: Session) -> Contact | None:
    return db.scalar(select(Contact).limit(1))


@router.get("", response_model=ContactOut)
def get_contact(
    db: Session = Depends(get_db),
) -> ContactOut:
    row = _load(db)
    if row is None:
        raise HTTPException(status_code=404, detail="Contact info not configured")
    return _out(row)


@router.put("", response_model=ContactUpdateResponse)
def update_contact(
    payload: ContactPatch,
    request: Request,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("contact", "edit")),
) -> ContactUpdateResponse:
    """Partial update. The first call creates the row, also with `{}`: missing
    addresses are stored as empty strings and the rest as null."""
    changes = payload.model_dump(exclude_unset=True)
    ip, user_agent = get_client_context(request)

    row = _load(db)
    created = row is None
    if row is None:
        row = Contact(address_en="", address_ar="", updated_by=user.id)
        db.add(row)
        db.flush()  # assign the singleton id for the audit trail
        log_action(
            db,
            actor_id=user.id,
            actor_email=user.email,
            entity_type="contact",
            entity_id=row.id,
            action="create",
            ip_address=ip,
            user_agent=user_agent,
        )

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
            entity_type="contact",
            entity_id=row.id,
            action="update",
            field_path=field,
            old_value=old_value,
            new_value=new_value,
            ip_address=ip,
            user_agent=user_agent,
        )

    if created or updated_fields:
        row.updated_by = user.id
        row.updated_at = utcnow()
        db.commit()
        background.add_task(notify_next_revalidate, _CONTACT_PATHS)

    return ContactUpdateResponse(contact=_out(row), updated_fields=updated_fields)
