import { NextResponse } from "next/server";

import { SESSION_COOKIE } from "@/lib/admin/constants";
import { BACKEND_TIMEOUT_MS, clientHeaders, FASTAPI_URL } from "@/lib/admin/proxy";

/**
 * Always signs this browser out, also when the backend is off or failing.
 * FastAPI ends the session itself and records who signed out; `revoked` says
 * whether that worked. If not, a copy of the token works until it expires.
 */
export async function POST(request: Request) {
  let revoked = false;
  try {
    const res = await fetch(`${FASTAPI_URL}/api/v1/auth/logout`, {
      method: "POST",
      headers: {
        ...clientHeaders(request),
        "content-type": "application/json",
        // FastAPI reads the session from here.
        cookie: request.headers.get("cookie") ?? "",
      },
      signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
    });
    revoked = res.ok;
  } catch {
    // The backend is off: the cookie is cleared below all the same.
  }

  const secure =
    (request.headers.get("x-forwarded-proto") ?? new URL(request.url).protocol)
      .split(",")[0]
      .trim()
      .replace(":", "") === "https";

  const response = NextResponse.json({ ok: true, revoked });
  // Same name and attributes as the cookie FastAPI sets at sign-in.
  response.cookies.set({
    name: SESSION_COOKIE,
    value: "",
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure,
    maxAge: 0,
  });
  return response;
}
