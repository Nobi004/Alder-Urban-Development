"""The single entry point for writing audit rows.

Every mutation in the API layer calls `log_action` inside the same
transaction as the change itself: if the change rolls back, so does its
audit row (no phantom entries); if the change commits, the trail commits
with it. Login/logout failures commit their own row explicitly.
"""

import logging

from sqlalchemy.orm import Session

from ..db.models import AuditLog

logger = logging.getLogger(__name__)


def log_action(
    db: Session,
    *,
    actor_id: str | None,
    actor_email: str,
    entity_type: str,
    action: str,
    entity_id: str | None = None,
    field_path: str | None = None,
    old_value=None,
    new_value=None,
    ip_address: str | None = None,
    user_agent: str | None = None,
) -> AuditLog:
    entry = AuditLog(
        actor_id=actor_id,
        actor_email=actor_email,
        entity_type=entity_type,
        entity_id=entity_id,
        action=action,
        field_path=field_path,
        old_value=old_value,
        new_value=new_value,
        ip_address=ip_address,
        user_agent=user_agent,
    )
    db.add(entry)
    return entry
