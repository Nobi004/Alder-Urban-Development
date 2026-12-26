import { cookies } from "next/headers";

import { FASTAPI_INTERNAL, SESSION_COOKIE } from "./constants";
import { readError } from "./errors";

/**
 * Server-side API client for the admin UI.
 *
 * Runs inside Server Components / layouts: reads the session cookie from the
 * request and forwards it to FastAPI directly (internal network, no proxy
 * hop). Never use this in client components — those call `/api/v1/*` on the
 * same origin instead (see `API_BASE`).
 */
export class AdminApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "AdminApiError";
  }
}

export async function adminFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  const headers = new Headers(init?.headers);
  if (token) {
    headers.set("cookie", `${SESSION_COOKIE}=${token}`);
  }
  if (init?.body && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }

  const res = await fetch(`${FASTAPI_INTERNAL}/api/v1${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (!res.ok) {
    throw new AdminApiError(
      res.status,
      await readError(res, res.statusText || `Request failed (${res.status})`),
    );
  }
  return (await res.json()) as T;
}
