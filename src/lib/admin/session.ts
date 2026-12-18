import { cookies } from "next/headers";

import { AdminApiError, adminFetch } from "./api";
import { SESSION_COOKIE } from "./constants";
import type { AdminUser } from "./types";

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
 */
export async function getCurrentAdmin(): Promise<AdminUser | null> {
  const cookieStore = await cookies();
  if (!cookieStore.get(SESSION_COOKIE)?.value) {
    return null;
  }
  try {
    return await adminFetch<AdminUser>("/auth/me");
  } catch (error) {
    if (error instanceof AdminApiError && (error.status === 401 || error.status === 403)) {
      return null;
    }
    // Backend unreachable / 5xx — surface it rather than bouncing to login,
    // which would hide an outage behind a sign-in form.
    throw error;
  }
}
