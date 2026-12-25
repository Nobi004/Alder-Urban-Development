"""File uploads — images for content blocks, logos, etc.

Files land in `settings.media_path` (default `<repo>/public/media`),
served by Next.js at `/media/*`. The client-supplied filename is never
used for the path: the file is stored under a generated UUID name, so
traversal and collisions are both impossible by construction.

Every upload creates a `media` DB row (tracked in the media library) and
is audited (action='upload', entity_type='media').
"""

from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, BackgroundTasks, Depends, File, HTTPException, Request, UploadFile
from sqlalchemy.orm import Session

from ..deps import get_client_context, require_scope
from ..schemas import UploadOut
from ...core.config import get_settings
from ...db.models import Media, User
from ...db.session import get_db
from ...services.audit import log_action

router = APIRouter(prefix="/uploads", tags=["uploads"])

# Images only for B2/B3. SVG is included because brand marks ship as SVG —
# it is admin-only, audited, and the media module can revisit serving
# strategy (CSP / separate origin) if needed.
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".svg", ".ico", ".avif"}


@router.post("", response_model=UploadOut, status_code=201)
async def upload_file(
    request: Request,
    background: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(require_scope("media", "edit")),
) -> UploadOut:
    settings = get_settings()

    original = file.filename or ""
    ext = Path(original).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        allowed = ", ".join(sorted(ALLOWED_EXTENSIONS))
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
    filename = f"{uuid4().hex}{ext}"
    (media_dir / filename).write_bytes(content)

    url = f"/media/{filename}"
    row = Media(
        filename=filename,
        url=url,
        original_name=original,
        content_type=file.content_type or "",
        size=len(content),
        uploaded_by=user.id,
    )
    db.add(row)

    ip, user_agent = get_client_context(request)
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
            "content_type": file.content_type or "",
        },
        ip_address=ip,
        user_agent=user_agent,
    )
    db.commit()
    db.refresh(row)

    return UploadOut(
        url=url,
        filename=filename,
        size=len(content),
        content_type=file.content_type or "",
    )
