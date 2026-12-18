"""Audit log reader — super_admin only (full trail across all entities).

Filters mirror the questions the client actually asks: what did this person
do, what happened to this record, what happened around this date.
"""

from datetime import datetime, time, timedelta, timezone

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..deps import require_role
from ..schemas import AuditEntryOut, AuditPage
from ...db.models import AuditLog
from ...db.session import get_db

router = APIRouter(prefix="/audit", tags=["audit"])

_MAX_LIMIT = 200


@router.get("", response_model=AuditPage)
def list_audit(
    db: Session = Depends(get_db),
    user=Depends(require_role("super_admin")),
    action: str | None = Query(default=None, max_length=16),
    entity_type: str | None = Query(default=None, max_length=64),
    actor: str | None = Query(default=None, max_length=255, description="email substring"),
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    limit: int = Query(default=50, ge=1, le=_MAX_LIMIT),
    offset: int = Query(default=0, ge=0),
) -> AuditPage:
    filters = []
    if action:
        filters.append(AuditLog.action == action)
    if entity_type:
        filters.append(AuditLog.entity_type == entity_type)
    if actor:
        filters.append(AuditLog.actor_email.ilike(f"%{actor}%"))
    if date_from:
        start = datetime.combine(date_from.date(), time.min, tzinfo=timezone.utc)
        filters.append(AuditLog.occurred_at >= start)
    if date_to:
        # Inclusive end-of-day.
        end = datetime.combine(date_to.date(), time.min, tzinfo=timezone.utc) + timedelta(days=1)
        filters.append(AuditLog.occurred_at < end)

    total = db.scalar(select(func.count()).select_from(AuditLog).where(*filters)) or 0
    rows = db.scalars(
        select(AuditLog)
        .where(*filters)
        .order_by(AuditLog.occurred_at.desc(), AuditLog.id.desc())
        .limit(limit)
        .offset(offset)
    ).all()

    return AuditPage(
        items=[AuditEntryOut.model_validate(r) for r in rows],
        total=total,
        limit=limit,
        offset=offset,
    )
