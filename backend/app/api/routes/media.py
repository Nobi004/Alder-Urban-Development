"""Media library management.

GET   /api/v1/media        — list assets with filters
PUT   /api/v1/media/:id    — update alt text (EN/AR)
PUT   /api/v1/media/:id/replace — replace the underlying file
DELETE /api/v1/media/:id   — delete file + DB row

Every change is audited. Replacement writes the new file under a new UUID
name and only removes the old file after the DB commit succeeds, so a
failed replace never loses the original.
"""

from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, BackgroundTasks, Depends, File, HTTPException, Request, UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..deps import get_client_context, require_scope
from ..schemas import MediaOut, MediaPatch, MediaUpdateResponse
from ...core.config import get_settings
from ...db.base import utcnow
from ...db.models import Media, User
from ...db.session import get_db
from ...services.audit import log_action
from ...services.revalidate import notify_next_revalidate

router = APIRouter(prefix="/media", tags=["media"])

_ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".svg", ".ico", ".avif"}

# Media appears on public pages — changes bust both locales.
_PUBLIC_PATHS = ["/en", "/ar"]


def _out(row: Media) -> MediaOut:
    return MediaOut.model_validate(row)


def _get_or_404(db: Session, media_id: str) -> Media:
    row = db.get(Media, media_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Media not found")
    return row


@router.get("", response_model=list[MediaOut])
def list_media(
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("media", "view")),
    filename: str | None = None,
    content_type: str | None = None,
) -> list[MediaOut]:
    query = select(Media).order_by(Media.updated_at.desc())
    if filename:
        query = query.where(Media.filename.ilike(f"%{filename}%"))
    if content_type:
        query = query.where(Media.content_type.ilike(f"%{content_type}%"))
    rows = db.scalars(query).all()
    return [_out(row) for row in rows]


@router.put("/{media_id}", response_model=MediaUpdateResponse)
def update_media(
    media_id: str,
    payload: MediaPatch,
    request: Request,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("media", "edit")),
) -> MediaUpdateResponse:
    row = _get_or_404(db, media_id)
    changes = payload.model_dump(exclude_unset=True)

    if not changes:
        return MediaUpdateResponse(media=_out(row), updated_fields=[])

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
            entity_type="media",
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
        db.commit()
        background.add_task(notify_next_revalidate, _PUBLIC_PATHS)

    return MediaUpdateResponse(media=_out(row), updated_fields=updated_fields)


@router.put("/{media_id}/replace", response_model=MediaUpdateResponse)
async def replace_media(
    media_id: str,
    request: Request,
    background: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("media", "edit")),
) -> MediaUpdateResponse:
    row = _get_or_404(db, media_id)
    settings = get_settings()

    original = file.filename or ""
    ext = Path(original).suffix.lower()
    if ext not in _ALLOWED_EXTENSIONS:
        allowed = ", ".join(sorted(_ALLOWED_EXTENSIONS))
        raise HTTPException(
            status_code=400,
            detail=f"File type '{ext or 'unknown'}' not allowed — use: {allowed}",
        )

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Empty file")
    if len(content) > settings.max_upload_bytes:
        limit_mb = settings.max_upload_bytes // (1024 * 1024)
        raise HTTPException(
            status_code=413, detail=f"File exceeds the {limit_mb} MB limit"
        )

    media_dir = settings.media_path
    media_dir.mkdir(parents=True, exist_ok=True)

    old_filename = row.filename
    new_filename = f"{uuid4().hex}{ext}"
    new_path = media_dir / new_filename
    new_path.write_bytes(content)

    old_value = {
        "url": row.url,
        "filename": row.filename,
        "original_name": row.original_name,
        "content_type": row.content_type,
        "size": row.size,
    }

    ip, user_agent = get_client_context(request)

    # Update the row first; only delete the old file after commit succeeds.
    row.filename = new_filename
    row.url = f"/media/{new_filename}"
    row.original_name = original
    row.content_type = file.content_type or ""
    row.size = len(content)
    row.uploaded_by = user.id
    row.updated_at = utcnow()

    try:
        db.commit()
    except Exception:
        # Rollback and clean up the new file — the old file is untouched.
        db.rollback()
        try:
            new_path.unlink()
        except OSError:
            pass
        raise

    # Commit succeeded — remove the old file.
    try:
        (media_dir / old_filename).unlink()
    except OSError:
        pass

    log_action(
        db,
        actor_id=user.id,
        actor_email=user.email,
        entity_type="media",
        entity_id=row.id,
        action="replace",
        old_value=old_value,
        new_value={
            "url": row.url,
            "filename": row.filename,
            "original_name": row.original_name,
            "content_type": row.content_type,
            "size": row.size,
        },
        ip_address=ip,
        user_agent=user_agent,
    )
    db.commit()
    background.add_task(notify_next_revalidate, _PUBLIC_PATHS)

    return MediaUpdateResponse(media=_out(row), updated_fields=["replace"])


@router.delete("/{media_id}")
def delete_media(
    media_id: str,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("media", "delete")),
) -> dict:
    row = _get_or_404(db, media_id)
    old_value = {
        "url": row.url,
        "filename": row.filename,
        "original_name": row.original_name,
        "content_type": row.content_type,
        "size": row.size,
    }

    ip, user_agent = get_client_context(request)
    log_action(
        db,
        actor_id=user.id,
        actor_email=user.email,
        entity_type="media",
        entity_id=row.id,
        action="delete",
        old_value=old_value,
        ip_address=ip,
        user_agent=user_agent,
    )
    db.delete(row)
    db.commit()

    # Remove the file from disk after the DB commit.
    media_dir = get_settings().media_path
    try:
        (media_dir / row.filename).unlink()
    except OSError:
        pass

    return {"ok": True}
