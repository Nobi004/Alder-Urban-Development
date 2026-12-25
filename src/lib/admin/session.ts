import { cookies } from "next/headers";

import { AdminApiError, adminFetch } from "./api";
import { ADMIN_DEV_MODE, SESSION_COOKIE } from "./constants";
import type { AdminUser } from "./types";

/**
 * Stand-in super_admin used only when ADMIN_DEV_MODE is on (local dev, never
 * in a production build). Lets every panel page render without a sign-in and
 * without the backend; pages that need real data show their own error notice.
 */
const DEV_MOCK_ADMIN: AdminUser = {
  id: "dev-mode-user",
  email: "admin@alder.dev",
  name: "Dev Admin",
  role: "super_admin",
  is_active: true,
};

/**
 * Current admin session, or null when signed out / token invalid.
 *
 * The admin layouts call this per request — FastAPI re-verifies the JWT
 * server-side; this result drives the shell and fallback screens only.
 *
 * Without a cookie the answer is immediately null and the backend is not
 * called at all. That matters at build time too: shell prerendering has no
 * request cookies, and a backend round-trip there would bake a failed fetch
 * into the static shell.
 *
 * In ADMIN_DEV_MODE the mock admin is returned instead of null, and a
 * backend that cannot be reached (network error) also falls back to it, so
 * the panel stays browsable with the backend switched off.
 */
export async function getCurrentAdmin(): Promise<AdminUser | null> {
  const cookieStore = await cookies();
  if (!cookieStore.get(SESSION_COOKIE)?.value) {
    return ADMIN_DEV_MODE ? DEV_MOCK_ADMIN : null;
  }
  try {
    return await adminFetch<AdminUser>("/auth/me");
  } catch (error) {
    if (error instanceof AdminApiError && (error.status === 401 || error.status === 403)) {
      return ADMIN_DEV_MODE ? DEV_MOCK_ADMIN : null;
    }
    if (ADMIN_DEV_MODE && !(error instanceof AdminApiError)) {
      // Network failure: the backend is off. Dev mode keeps the panel open.
      return DEV_MOCK_ADMIN;
    }
    // Backend 5xx or unreachable outside dev mode — surface it rather than
    // bouncing to login, which would hide an outage behind a sign-in form.
    throw error;
  }
}
