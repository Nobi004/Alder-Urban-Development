/**
 * Shared by the login and logout route handlers, which answer in place of the
 * `/api/v1` rewrite.
 */
export const FASTAPI_URL = process.env.FASTAPI_URL ?? "http://127.0.0.1:8000";

/** A hanging backend must not hang the sign-in or sign-out button. */
export const BACKEND_TIMEOUT_MS = 10_000;

/** Who is calling, for the audit log and the sign-in limit. */
export function clientHeaders(request: Request): Record<string, string> {
  const headers: Record<string, string> = {};
  for (const name of ["x-forwarded-for", "user-agent"]) {
    const value = request.headers.get(name);
    if (value) headers[name] = value;
  }
  // Tells FastAPI to believe the address, also from a host without a fixed one.
  const secret = process.env.REVALIDATE_SECRET;
  if (secret) headers["x-alder-proxy-secret"] = secret;
  return headers;
}
