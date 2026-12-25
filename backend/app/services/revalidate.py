"""Best-effort content revalidation webhook → Next.js `/api/revalidate`.

Called after commit via FastAPI BackgroundTasks so the response is never
blocked on the public site. Failures are logged, never surfaced to the
editor — content is already saved either way.
"""

import logging

import httpx

from ..core.config import get_settings

logger = logging.getLogger(__name__)


def notify_next_revalidate(paths: list[str]) -> None:
    settings = get_settings()
    if not settings.next_revalidate_url or not paths:
        return
    try:
        resp = httpx.post(
            settings.next_revalidate_url,
            json={"secret": settings.revalidate_secret, "paths": paths},
            timeout=3.0,
        )
        if resp.status_code >= 400:
            logger.warning(
                "revalidate webhook returned %s for paths=%s", resp.status_code, paths
            )
    except httpx.HTTPError as exc:
        logger.warning("revalidate webhook failed for paths=%s: %s", paths, exc)
