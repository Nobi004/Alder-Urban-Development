"""Slows down password guessing, using the failed logins in `audit_logs`.

The database is shared, so the limits hold across workers and restarts. A
refused attempt is not checked and not recorded: it cannot fill the audit log
or lengthen the block, which ends when the failures leave the window.
"""

from datetime import timedelta, timezone

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from ..db.base import utcnow
from ..db.models import AuditLog

WINDOW = timedelta(minutes=10)

# One address guessing at one account.
MAX_PER_ACCOUNT_AND_IP = 5
# One address trying many accounts. An office can share an address.
MAX_PER_IP = 30
# Many addresses guessing at one account.
MAX_PER_ACCOUNT = 20
# That last limit would let strangers keep an admin out, so it does not apply
# to an address the account signed in from recently.
KNOWN_IP_AGE = timedelta(days=30)

_LOGINS = (AuditLog.entity_type == "auth", AuditLog.action == "login")


def seconds_until_allowed(db: Session, email: str, ip: str | None) -> int:
    """0 when a login may be tried now, otherwise how long to wait."""
    now = utcnow()
    recent = AuditLog.occurred_at > now - WINDOW
    # A failed login stores the email as entity_id, a successful one the user id.
    for_account = AuditLog.entity_id == email
    failed = or_(AuditLog.actor_id.is_(None), AuditLog.entity_id != AuditLog.actor_id)
    from_ip = AuditLog.ip_address == ip

    limits = [(MAX_PER_ACCOUNT, (for_account,))]
    if ip is not None:
        known = db.scalar(
            select(AuditLog.id)
            .where(
                *_LOGINS,
                AuditLog.actor_email == email,
                AuditLog.entity_id == AuditLog.actor_id,
                from_ip,
                AuditLog.occurred_at >= now - KNOWN_IP_AGE,
            )
            .limit(1)
        )
        if known is not None:
            limits.clear()
        limits += [(MAX_PER_ACCOUNT_AND_IP, (for_account, from_ip)), (MAX_PER_IP, (from_ip,))]

    wait = 0
    for limit, conditions in limits:
        # The failure whose departure from the window frees a place.
        blocking = db.scalar(
            select(AuditLog.occurred_at)
            .where(*_LOGINS, failed, recent, *conditions)
            .order_by(AuditLog.occurred_at.desc())
            .offset(limit - 1)
            .limit(1)
        )
        if blocking is not None:
            left = blocking.replace(tzinfo=timezone.utc) + WINDOW - now
            # Clamped, in case the database keeps another time zone.
            seconds = min(max(int(left.total_seconds()) + 1, 1), int(WINDOW.total_seconds()))
            wait = max(wait, seconds)
    return wait
