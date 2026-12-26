"""Content blocks — the polymorphic editable sections (hero, intro, sector
scenes, or any free-form type an editor invents).

Design notes
------------
* Scope: ONE grant, `content_blocks`, covers every block type. Block types
  are free-form by design, so per-type grants could never cover a novel
  type — super_admin can still grant finer-grained section scopes later if
  the taxonomy hardens.
* Uniqueness: (block_type, entity_id, locale) — `entity_id=''` is the
  singleton sentinel (hero/intro); sector scenes pass e.g. 'food'.
* Audit: top-level field changes get one row each; `content` diffs
  sub-key by sub-key with `field_path='content.<key>'`, so "who changed
  which line of the block" stays answerable.
* Versioning: every successful PUT snapshots the *previous* state into
  `content_versions` before applying changes, so editors can roll back.
* Revalidate: only when the block is (or becomes) published — draft edits
  have no public effect.
"""

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..deps import (
    can_view_drafts,
    ensure_can_publish,
    get_client_context,
    require_role,
    require_scope,
)
from ..schemas import (
    ContentBlockCreate,
    ContentBlockOut,
    ContentBlockPatch,
    ContentBlockUpdateResponse,
    ContentVersionListResponse,
    ContentVersionOut,
    Locale,
    OkResponse,
)
from ...db.base import utcnow
from ...db.models import BLOCK_STATUSES, ContentBlock, ContentVersion, User
from ...db.session import get_db
from ...services.audit import log_action
from ...services.media_refs import with_current_urls
from ...services.revalidate import notify_next_revalidate

router = APIRouter(prefix="/content", tags=["content"])

# Until B5 maps blocks to routes, any published change busts both locales.
_PUBLIC_PATHS = ["/en", "/ar"]

# Column-level fields (everything except the JSON body, diffed separately).
_FIELDS = ("block_type", "entity_id", "locale", "status")


def _out(row: ContentBlock) -> ContentBlockOut:
    return ContentBlockOut.model_validate(row)


def _dump(row: ContentBlock) -> dict:
    return {
        "id": row.id,
        "block_type": row.block_type,
        "entity_id": row.entity_id,
        "locale": row.locale,
        "status": row.status,
        "content": row.content,
    }


def _snapshot_version(
    db: Session,
    row: ContentBlock,
    user: User,
) -> None:
    """Write the current state of a content block as a new version row.

    Called *before* applying changes so the version captures the pre-edit
    state. Version numbers increment per content block.
    """
    max_version = db.scalar(
        select(ContentVersion.version_number)
        .where(ContentVersion.content_block_id == row.id)
        .order_by(ContentVersion.version_number.desc())
    )
    next_version = (max_version or 0) + 1

    version = ContentVersion(
        content_block_id=row.id,
        version_number=next_version,
        block_type=row.block_type,
        entity_id=row.entity_id,
        locale=row.locale,
        content=dict(row.content or {}),
        status=row.status,
        created_by=user.id,
    )
    db.add(version)


def _get_or_404(db: Session, block_id: str) -> ContentBlock:
    row = db.get(ContentBlock, block_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Content block not found")
    return row


def _assert_scope_free(
    db: Session, block_type: str, entity_id: str, locale: str, exclude_id: str | None
) -> None:
    """409 when another row already owns (block_type, entity_id, locale)."""
    query = select(ContentBlock.id).where(
        ContentBlock.block_type == block_type,
        ContentBlock.entity_id == entity_id,
        ContentBlock.locale == locale,
    )
    if exclude_id is not None:
        query = query.where(ContentBlock.id != exclude_id)
    if db.scalar(query) is not None:
        raise HTTPException(
            status_code=409,
            detail="A block with this type, entity and locale already exists",
        )


def _flush_or_409(db: Session) -> None:
    """Send the change now, so a lost race on the unique key is the same 409."""
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A block with this type, entity and locale already exists",
        )


@router.get("", response_model=list[ContentBlockOut])
def list_content(
    db: Session = Depends(get_db),
    block_type: str | None = None,
    locale: Locale | None = None,
    status: str | None = None,
    entity_id: str | None = None,
    drafts: bool = Depends(can_view_drafts("content_blocks")),
) -> list[ContentBlockOut]:
    query = select(ContentBlock)
    if not drafts:
        query = query.where(ContentBlock.status == "published")
    if block_type:
        query = query.where(ContentBlock.block_type == block_type)
    if locale:
        query = query.where(ContentBlock.locale == locale)
    if status:
        if status not in BLOCK_STATUSES:
            raise HTTPException(status_code=422, detail="Unknown status")
        query = query.where(ContentBlock.status == status)
    if entity_id is not None:
        query = query.where(ContentBlock.entity_id == entity_id)

    rows = db.scalars(
        query.order_by(
            ContentBlock.block_type, ContentBlock.entity_id, ContentBlock.locale
        )
    ).all()
    return [_out(row) for row in rows]


@router.post("", response_model=ContentBlockOut, status_code=201)
def create_content(
    payload: ContentBlockCreate,
    request: Request,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("content_blocks", "edit")),
) -> ContentBlockOut:
    _assert_scope_free(db, payload.block_type, payload.entity_id, payload.locale, None)

    if payload.status == "published":
        ensure_can_publish(db, user, "content_blocks")
    row = ContentBlock(**payload.model_dump())
    row.updated_by = user.id
    if row.status == "published":
        row.published_at = utcnow()
    db.add(row)
    _flush_or_409(db)  # also assigns the id the audit row references

    ip, user_agent = get_client_context(request)
    log_action(
        db,
        actor_id=user.id,
        actor_email=user.email,
        entity_type="content_blocks",
        entity_id=row.id,
        action="create",
        new_value=_dump(row),
        ip_address=ip,
        user_agent=user_agent,
    )
    db.commit()

    if row.status == "published":
        background.add_task(notify_next_revalidate, _PUBLIC_PATHS)
    return _out(row)


@router.put("/{block_id}", response_model=ContentBlockUpdateResponse)
def update_content(
    block_id: str,
    payload: ContentBlockPatch,
    request: Request,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("content_blocks", "edit")),
) -> ContentBlockUpdateResponse:
    row = _get_or_404(db, block_id)
    changes = payload.model_dump(exclude_unset=True)

    if not changes:
        return ContentBlockUpdateResponse(block=_out(row), updated_fields=[])
    if changes.get("status", row.status) != row.status:
        ensure_can_publish(db, user, "content_blocks")

    # --- snapshot previous state as a version before mutating -------------
    _snapshot_version(db, row, user)

    was_published = row.status == "published"
    ip, user_agent = get_client_context(request)
    updated_fields: list[str] = []

    # --- scope columns (incl. the unique key) -----------------------------
    scope_fields = [f for f in ("block_type", "entity_id", "locale") if f in changes]
    if scope_fields:
        target = {
            "block_type": changes.get("block_type", row.block_type),
            "entity_id": changes.get("entity_id", row.entity_id),
            "locale": changes.get("locale", row.locale),
        }
        if any(getattr(row, f) != target[f] for f in scope_fields):
            _assert_scope_free(
                db, target["block_type"], target["entity_id"], target["locale"], row.id
            )

    for field in _FIELDS:
        if field not in changes:
            continue
        old_value = getattr(row, field)
        new_value = changes[field]
        if old_value == new_value:
            continue
        setattr(row, field, new_value)
        updated_fields.append(field)
        if field == "status":
            action = "publish" if new_value == "published" else "unpublish"
            row.published_at = utcnow() if new_value == "published" else None
        else:
            action = "update"
        log_action(
            db,
            actor_id=user.id,
            actor_email=user.email,
            entity_type="content_blocks",
            entity_id=row.id,
            action=action,
            field_path=field,
            old_value=old_value,
            new_value=new_value,
            ip_address=ip,
            user_agent=user_agent,
        )

    # --- rich body: one audit row per changed sub-key ---------------------
    if "content" in changes:
        new_content = changes["content"]
        old_content = dict(row.content or {})
        if old_content != new_content:
            row.content = new_content
            updated_fields.append("content")
            for key in sorted(set(old_content) | set(new_content)):
                old_v = old_content.get(key)
                new_v = new_content.get(key)
                if old_v == new_v:
                    continue
                log_action(
                    db,
                    actor_id=user.id,
                    actor_email=user.email,
                    entity_type="content_blocks",
                    entity_id=row.id,
                    action="update",
                    field_path=f"content.{key}",
                    old_value=old_v,
                    new_value=new_v,
                    ip_address=ip,
                    user_agent=user_agent,
                )

    if updated_fields:
        row.updated_by = user.id
        row.updated_at = utcnow()
        _flush_or_409(db)
        db.commit()

    now_published = row.status == "published"
    if updated_fields and (was_published or now_published):
        background.add_task(notify_next_revalidate, _PUBLIC_PATHS)

    return ContentBlockUpdateResponse(
        block=_out(row), updated_fields=updated_fields
    )


@router.get("/{block_id}/versions", response_model=ContentVersionListResponse)
def list_versions(
    block_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("super_admin")),
) -> ContentVersionListResponse:
    _get_or_404(db, block_id)
    rows = db.scalars(
        select(ContentVersion)
        .where(ContentVersion.content_block_id == block_id)
        .order_by(ContentVersion.version_number.desc())
    ).all()
    return ContentVersionListResponse(
        versions=[ContentVersionOut.model_validate(r) for r in rows]
    )


@router.post(
    "/{block_id}/versions/{version_number}/restore",
    response_model=ContentBlockUpdateResponse,
)
def restore_version(
    block_id: str,
    version_number: int,
    request: Request,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("content_blocks", "edit")),
) -> ContentBlockUpdateResponse:
    row = _get_or_404(db, block_id)

    version = db.scalar(
        select(ContentVersion).where(
            ContentVersion.content_block_id == block_id,
            ContentVersion.version_number == version_number,
        )
    )
    if version is None:
        raise HTTPException(status_code=404, detail="Version not found")

    if version.status != row.status:
        ensure_can_publish(db, user, "content_blocks")
    # Another block may have taken the version's place since.
    _assert_scope_free(db, version.block_type, version.entity_id, version.locale, row.id)

    # Snapshot the current state before overwriting (so it's recoverable).
    _snapshot_version(db, row, user)

    ip, user_agent = get_client_context(request)
    old_value = _dump(row)

    # Restore the versioned state onto the current row.
    row.block_type = version.block_type
    row.entity_id = version.entity_id
    row.locale = version.locale
    # A file replaced since then has a new URL, and the old one is gone.
    row.content = with_current_urls(db, dict(version.content))
    row.status = version.status
    row.updated_by = user.id
    row.updated_at = utcnow()
    if version.status == "published":
        row.published_at = utcnow()
    else:
        row.published_at = None

    log_action(
        db,
        actor_id=user.id,
        actor_email=user.email,
        entity_type="content_blocks",
        entity_id=row.id,
        action="restore",
        field_path=None,
        old_value=old_value,
        new_value=_dump(row),
        ip_address=ip,
        user_agent=user_agent,
    )
    _flush_or_409(db)
    db.commit()

    now_published = row.status == "published"
    if now_published:
        background.add_task(notify_next_revalidate, _PUBLIC_PATHS)

    return ContentBlockUpdateResponse(
        block=_out(row), updated_fields=["restore"]
    )


@router.delete("/{block_id}", response_model=OkResponse)
def delete_content(
    block_id: str,
    request: Request,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("content_blocks", "delete")),
) -> OkResponse:
    row = _get_or_404(db, block_id)
    snapshot = _dump(row)
    was_published = row.status == "published"

    ip, user_agent = get_client_context(request)
    log_action(
        db,
        actor_id=user.id,
        actor_email=user.email,
        entity_type="content_blocks",
        entity_id=row.id,
        action="delete",
        old_value=snapshot,
        ip_address=ip,
        user_agent=user_agent,
    )
    db.delete(row)
    db.commit()
    if was_published:
        background.add_task(notify_next_revalidate, _PUBLIC_PATHS)
    return OkResponse()
