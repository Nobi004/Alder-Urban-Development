"""Site settings — the singleton branding/metadata row.

GET synthesises defaults when the row doesn't exist yet (no write on read).
PUT diffs field-by-field: every changed field becomes its own audit row with
exact old/new values, then the public site is revalidated (best-effort).
"""

from fastapi import APIRouter, BackgroundTasks, Depends, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..deps import get_client_context, require_scope
from ..schemas import SiteSettingFields, SiteSettingOut, SiteSettingUpdateResponse
from ...db.base import utcnow
from ...db.models import SiteSetting, User
from ...db.session import get_db
from ...services.audit import log_action
from ...services.revalidate import notify_next_revalidate

router = APIRouter(prefix="/settings", tags=["settings"])

# Locale variants of the public site — a settings change must bust both.
_PUBLIC_PATHS = ["/en", "/ar"]


def _defaults() -> SiteSettingOut:
    return SiteSettingOut(social_links={}, updated_at=None, updated_by=None)


def _load(db: Session) -> SiteSetting | None:
    return db.scalar(select(SiteSetting).limit(1))


def _as_dict(row: SiteSetting) -> SiteSettingOut:
    return SiteSettingOut.model_validate(row)


@router.get("/site", response_model=SiteSettingOut)
def get_site(
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("site_settings", "view")),
) -> SiteSettingOut:
    row = _load(db)
    return _as_dict(row) if row is not None else _defaults()


@router.put("/site", response_model=SiteSettingUpdateResponse)
def update_site(
    payload: SiteSettingFields,
    request: Request,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("site_settings", "edit")),
) -> SiteSettingUpdateResponse:
    changes = payload.model_dump(exclude_unset=True)

    row = _load(db)
    if row is None:
        row = SiteSetting()
        db.add(row)
        db.flush()  # assign the singleton id for the audit trail

    if not changes:
        return SiteSettingUpdateResponse(
            setting=_as_dict(row), updated_fields=[]
        )

    ip, user_agent = get_client_context(request)
    updated_fields: list[str] = []
    for field, new_value in changes.items():
        old_value = getattr(row, field)
        if field == "social_links" and old_value is None:
            old_value = {}
        if old_value == new_value:
            continue
        setattr(row, field, new_value)
        updated_fields.append(field)
        log_action(
            db,
            actor_id=user.id,
            actor_email=user.email,
            entity_type="site_settings",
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
        row.updated_by = user.id
        db.commit()
        background.add_task(notify_next_revalidate, _PUBLIC_PATHS)

    return SiteSettingUpdateResponse(setting=_as_dict(row), updated_fields=updated_fields)
