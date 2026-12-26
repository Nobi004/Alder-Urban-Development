"""Point content at a media file's new URL after the file is replaced.

A replaced file gets a new URL, because /media/* is cached for a year. The
old URL is a random name, so finding it as text is exact.
"""

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from ..db.models import AuditLog, ContentBlock, Legal, NavItem, News, SiteSetting, User
from .audit import log_action

_TEXT_FIELDS = {
    News: ("featured_image_url", "body_en", "body_ar"),
    SiteSetting: ("logo_en", "logo_ar", "favicon"),
    Legal: ("body_en", "body_ar"),
    NavItem: ("href",),
}


def _swap(value, old_url: str, new_url: str):
    """`value` with the URL replaced in every string, however deeply nested."""
    if isinstance(value, str):
        return value.replace(old_url, new_url)
    if isinstance(value, list):
        return [_swap(item, old_url, new_url) for item in value]
    if isinstance(value, dict):
        return {key: _swap(item, old_url, new_url) for key, item in value.items()}
    return value


def with_current_urls(db: Session, content):
    """Old content, such as a restored version, with today's media URLs. The
    audit log knows every replacement, in order."""
    if "/media/" not in str(content):
        return content
    replaced = db.execute(
        select(AuditLog.old_value, AuditLog.new_value)
        .where(AuditLog.entity_type == "media", AuditLog.action == "replace")
        .order_by(AuditLog.occurred_at)
    )
    for old, new in replaced:
        content = _swap(content, old["url"], new["url"])
    return content


def replace_media_url(
    db: Session,
    *,
    old_url: str,
    new_url: str,
    user: User,
    ip_address: str | None,
    user_agent: str | None,
) -> bool:
    """Update and audit every reference. The caller commits. True if any."""

    def record(row, field_path: str, old_value, new_value) -> None:
        log_action(
            db,
            actor_id=user.id,
            actor_email=user.email,
            entity_type="nav" if isinstance(row, NavItem) else row.__tablename__,
            entity_id=row.id,
            action="update",
            field_path=field_path,
            old_value=old_value,
            new_value=new_value,
            ip_address=ip_address,
            user_agent=user_agent,
        )
        if hasattr(row, "updated_by"):
            row.updated_by = user.id

    changed = False
    for model, fields in _TEXT_FIELDS.items():
        matches = or_(*(getattr(model, field).contains(old_url) for field in fields))
        for row in db.scalars(select(model).where(matches)):
            for field in fields:
                old_value = getattr(row, field)
                new_value = _swap(old_value, old_url, new_url)
                if new_value != old_value:
                    setattr(row, field, new_value)
                    record(row, field, old_value, new_value)
                    changed = True

    for block in db.scalars(select(ContentBlock)):
        old_content = block.content or {}
        new_content = _swap(old_content, old_url, new_url)
        if new_content != old_content:
            block.content = new_content
            for key in old_content:
                if old_content[key] != new_content[key]:
                    record(block, f"content.{key}", old_content[key], new_content[key])
            changed = True
    return changed
