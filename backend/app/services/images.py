"""What an uploaded image really is, read from its first bytes.

The file name and the declared type come from the client, so both must agree
with the content. SVG is not accepted: it can carry scripts, and uploads are
served from the site's own origin.
"""

from pathlib import Path

from fastapi import HTTPException, UploadFile

from ..core.config import get_settings

# verified type -> (stored extension, accepted extensions, accepted declared types)
_TYPES = {
    "image/jpeg": (".jpg", {".jpg", ".jpeg"}, {"image/jpeg", "image/jpg", "image/pjpeg"}),
    "image/png": (".png", {".png"}, {"image/png"}),
    "image/gif": (".gif", {".gif"}, {"image/gif"}),
    "image/webp": (".webp", {".webp"}, {"image/webp"}),
    "image/avif": (".avif", {".avif"}, {"image/avif"}),
    "image/x-icon": (".ico", {".ico"}, {"image/x-icon", "image/vnd.microsoft.icon"}),
}
_ALLOWED_EXTENSIONS = {ext for _, extensions, _ in _TYPES.values() for ext in extensions}

# Sent by clients that do not know the type; the content decides.
_UNDECLARED = {"", "application/octet-stream"}


def _sniff(content: bytes) -> str | None:
    if content.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if content.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if content.startswith((b"GIF87a", b"GIF89a")):
        return "image/gif"
    if content[:4] == b"RIFF" and content[8:12] == b"WEBP":
        return "image/webp"
    if content.startswith(b"\x00\x00\x01\x00") and content[4:6] not in (b"", b"\x00\x00"):
        return "image/x-icon"
    if content[4:8] == b"ftyp":
        box = content[8 : min(int.from_bytes(content[:4], "big"), 256)]
        # Major brand, minor version, then the compatible brands.
        brands = {box[i : i + 4] for i in range(0, len(box), 4) if i != 4}
        if brands & {b"avif", b"avis"}:
            return "image/avif"
    return None


def read_image(file: UploadFile) -> tuple[bytes, str, str]:
    """(content, stored extension, content type), or 400/413 when refused."""
    ext = Path(file.filename or "").suffix.lower()
    if ext not in _ALLOWED_EXTENSIONS:
        allowed = ", ".join(sorted(_ALLOWED_EXTENSIONS))
        raise HTTPException(
            status_code=400,
            detail=f"File type '{ext or 'unknown'}' not allowed — use: {allowed}",
        )

    limit = get_settings().max_upload_bytes
    content = file.file.read(limit + 1)
    if not content:
        raise HTTPException(status_code=400, detail="Empty file")
    if len(content) > limit:
        raise HTTPException(
            status_code=413, detail=f"File exceeds the {limit // (1024 * 1024)} MB limit"
        )

    content_type = _sniff(content)
    declared = (file.content_type or "").partition(";")[0].strip().lower()
    if content_type is not None:
        stored_ext, extensions, declared_types = _TYPES[content_type]
        if ext in extensions and declared in declared_types | _UNDECLARED:
            return content, stored_ext, content_type
    raise HTTPException(
        status_code=400,
        detail=f"The file is not a valid {ext} image, or its type does not match its name",
    )
