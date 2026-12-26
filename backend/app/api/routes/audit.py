"""Audit log reader — super_admin only (full trail across all entities).

Filters mirror the questions the client actually asks: what did this person
do, what happened to this record, what happened around this date.
"""

import re
from datetime import datetime, time, timedelta, timezone

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy import func, select
from sqlalchemy.orm import Session

import csv
import io

from ..deps import require_role
from ..schemas import AuditEntryOut, AuditPage
from ...db.models import AuditLog
from ...db.session import get_db

router = APIRouter(prefix="/audit", tags=["audit"])

_MAX_LIMIT = 200

# Spreadsheet apps run a cell that starts like this as a formula. In some regions
# they also split a line at semicolons or tabs, which makes new cells.
_FORMULA = re.compile(r"(^|[;\t])( *[=+\-@＝＋－＠])")


def _csv_cell(value) -> str:
    """Text for one cell. An apostrophe in front of a would-be formula makes a
    spreadsheet show it as plain text."""
    text = "" if value is None else str(value)
    if not isinstance(value, str):
        return text
    text = _FORMULA.sub(r"\1'\2", text)
    return f"'{text}" if text.startswith(("\t", "\r", "\n")) else text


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


@router.get("/export", response_class=StreamingResponse)
def export_audit(
    db: Session = Depends(get_db),
    user=Depends(require_role("super_admin")),
    action: str | None = Query(default=None, max_length=16),
    entity_type: str | None = Query(default=None, max_length=64),
    actor: str | None = Query(default=None, max_length=255),
    date_from: datetime | None = None,
    date_to: datetime | None = None,
) -> StreamingResponse:
    """Export audit trail as CSV — super_admin only."""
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
        end = datetime.combine(date_to.date(), time.min, tzinfo=timezone.utc) + timedelta(days=1)
        filters.append(AuditLog.occurred_at < end)

    rows = db.scalars(
        select(AuditLog)
        .where(*filters)
        .order_by(AuditLog.occurred_at.desc(), AuditLog.id.desc())
    ).all()

    def iter_csv():
        buffer = io.StringIO()
        writer = csv.writer(buffer)
        writer.writerow(
            [
                "id",
                "occurred_at",
                "actor_id",
                "actor_email",
                "entity_type",
                "entity_id",
                "action",
                "field_path",
                "old_value",
                "new_value",
                "ip_address",
                "user_agent",
            ]
        )
        yield buffer.getvalue()
        buffer.seek(0)
        buffer.truncate(0)

        for row in rows:
            writer.writerow(
                [
                    _csv_cell(value)
                    for value in (
                        row.id,
                        row.occurred_at.isoformat() if row.occurred_at else "",
                        row.actor_id,
                        row.actor_email,
                        row.entity_type,
                        row.entity_id,
                        row.action,
                        row.field_path,
                        row.old_value,
                        row.new_value,
                        row.ip_address,
                        row.user_agent,
                    )
                ]
            )
            yield buffer.getvalue()
            buffer.seek(0)
            buffer.truncate(0)

    return StreamingResponse(
        iter_csv(),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=audit_export.csv"},
    )
