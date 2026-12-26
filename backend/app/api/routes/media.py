"""Media library management.

GET   /api/v1/media        — list assets with filters
PUT   /api/v1/media/:id    — update alt text (EN/AR)
PUT   /api/v1/media/:id/replace — replace the underlying file
DELETE /api/v1/media/:id   — delete file + DB row

Every change is audited. Replacement writes the new file under a new UUID
name, because /media/* is cached for a year, and points the content that used
the old URL at the new one in the same transaction. The old file is removed
only after the commit succeeds, so a failed replace never loses the original.
"""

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
from ...services.images import read_image
from ...services.media_refs import replace_media_url
from ...services.revalidate import notify_next_revalidate

router = APIRouter(prefix="/media", tags=["media"])

# Media appears on public pages — changes bust both locales.
_PUBLIC_PATHS = ["/en", "/ar"]
# Other pages that can show a replaced file.
_REFERENCE_PATHS = [
    f"/{locale}/{page}" for locale in ("en", "ar") for page in ("news", "privacy", "terms")
]


def _out(row: Media) -> MediaOut:
    return MediaOut.model_validate(row)


def _file_fields(row: Media) -> dict:
    return {
        "url": row.url,
        "filename": row.filename,
        "original_name": row.original_name,
        "content_type": row.content_type,
        "size": row.size,
    }


def _get_or_404(db: Session, media_id: str) -> Media:
    row = db.get(Media, media_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Media not found")
    return row


@router.get("", response_model=list[MediaOut])
def list_media(
    db: Session = Depends(get_db),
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
def replace_media(
    media_id: str,
    request: Request,
    background: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("media", "edit")),
) -> MediaUpdateResponse:
    row = _get_or_404(db, media_id)
    content, ext, content_type = read_image(file)

    media_dir = get_settings().media_path
    media_dir.mkdir(parents=True, exist_ok=True)

    old_value = _file_fields(row)
    new_filename = f"{uuid4().hex}{ext}"
    new_path = media_dir / new_filename
    ip, user_agent = get_client_context(request)

    try:
        new_path.write_bytes(content)
        row.filename = new_filename
        row.url = f"/media/{new_filename}"
        row.original_name = file.filename or ""
        row.content_type = content_type
        row.size = len(content)
        row.uploaded_by = user.id
        row.updated_at = utcnow()
        log_action(
            db,
            actor_id=user.id,
            actor_email=user.email,
            entity_type="media",
            entity_id=row.id,
            action="replace",
            old_value=old_value,
            new_value=_file_fields(row),
            ip_address=ip,
            user_agent=user_agent,
        )
        moved = replace_media_url(
            db,
            old_url=old_value["url"],
            new_url=row.url,
            user=user,
            ip_address=ip,
            user_agent=user_agent,
        )
        db.commit()
    except Exception:
        # Nothing was saved: drop the new file, the old one is untouched.
        db.rollback()
        new_path.unlink(missing_ok=True)
        raise

    # Commit succeeded — remove the old file.
    try:
        (media_dir / old_value["filename"]).unlink()
    except OSError:
        pass

    background.add_task(
        notify_next_revalidate, _PUBLIC_PATHS + (_REFERENCE_PATHS if moved else [])
    )
    return MediaUpdateResponse(media=_out(row), updated_fields=["replace"])


@router.delete("/{media_id}")
def delete_media(
    media_id: str,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("media", "delete")),
) -> dict:
    row = _get_or_404(db, media_id)
    old_value = _file_fields(row)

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
