"""File uploads — images for content blocks, logos, etc.

Files land in `settings.media_path` (default `<repo>/public/media`),
served by Next.js at `/media/*`. The client-supplied filename is never
used for the path: the file is stored under a generated UUID name, so
traversal and collisions are both impossible by construction. The extension
comes from the verified content (`services/images.py`).

Every upload creates a `media` DB row (tracked in the media library) and
is audited (action='upload', entity_type='media').
"""

from uuid import uuid4

from fastapi import APIRouter, Depends, File, Request, UploadFile
from sqlalchemy.orm import Session

from ..deps import get_client_context, require_scope
from ..schemas import UploadOut
from ...core.config import get_settings
from ...db.models import Media, User
from ...db.session import get_db
from ...services.audit import log_action
from ...services.images import read_image

router = APIRouter(prefix="/uploads", tags=["uploads"])


@router.post("", response_model=UploadOut, status_code=201)
def upload_file(
    request: Request,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("media", "edit")),
) -> UploadOut:
    content, ext, content_type = read_image(file)
    original = file.filename or ""

    media_dir = get_settings().media_path
    media_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid4().hex}{ext}"
    url = f"/media/{filename}"
    path = media_dir / filename

    ip, user_agent = get_client_context(request)
    try:
        path.write_bytes(content)
        row = Media(
            filename=filename,
            url=url,
            original_name=original,
            content_type=content_type,
            size=len(content),
            uploaded_by=user.id,
        )
        db.add(row)
        db.flush()  # assign the id before the audit row references it
        log_action(
            db,
            actor_id=user.id,
            actor_email=user.email,
            entity_type="media",
            entity_id=row.id,
            action="upload",
            new_value={
                "url": url,
                "original_name": original,
                "size": len(content),
                "content_type": content_type,
            },
            ip_address=ip,
            user_agent=user_agent,
        )
        db.commit()
    except Exception:
        path.unlink(missing_ok=True)  # nothing refers to it
        raise

    return UploadOut(
        url=url, filename=filename, size=len(content), content_type=content_type
    )
