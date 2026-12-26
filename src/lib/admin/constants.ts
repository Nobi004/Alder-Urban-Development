/**
 * Session cookie name — MUST match `cookie_name` in
 * `backend/app/core/config.py`. One string, two systems: change both.
 */
export const SESSION_COOKIE = "alder_session";

/** API base for *server-side* fetches (no proxy hop, cookie forwarded manually). */
export const FASTAPI_INTERNAL =
  process.env.FASTAPI_INTERNAL_URL ?? "http://127.0.0.1:8000";

/** API base for *browser* fetches — same origin, proxied by the Next rewrite. */
export const API_BASE = "/api/v1";

/** Upload types FastAPI accepts (`_TYPES` in `services/images.py`). */
export const IMAGE_ACCEPT = ".jpg,.jpeg,.png,.webp,.gif,.ico,.avif";

/** Dev mode: skips the login redirect (local testing only, never production). */
export const ADMIN_DEV_MODE =
  process.env.NODE_ENV !== "production" &&
  process.env.NEXT_PUBLIC_ADMIN_DEV_MODE === "true";
