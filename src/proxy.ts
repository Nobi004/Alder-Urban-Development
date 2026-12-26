import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";

import { SESSION_COOKIE } from "./lib/admin/constants";
import { ADMIN_DEV_MODE } from "./lib/admin/constants";
import { routing } from "./i18n/routing";

const intlMiddleware = createMiddleware(routing);

/**
 * Next.js 16 renamed the `middleware` file convention to `proxy`.
 *
 * Two jobs, in order:
 *
 *  1. **Admin session guard** — optimistic, cookie-presence only. Runs
 *     before rendering, so anonymous visitors get a real 307 to the login
 *     page instead of a redirect attempted mid-stream inside the PPR shell
 *     (which cannot change the status code). The panel layout re-validates
 *     the token against FastAPI, and FastAPI authorises every API call —
 *     this check is UX, not security.
 *     When ADMIN_DEV_MODE is true, this guard is skipped entirely so you can
 *     browse /admin without signing in (local testing only).
 *  2. **next-intl locale handling** for the public site:
 *       `/`       -> 307 `/en`   (deterministic, no browser-language detection)
 *       `/ar`     -> passthrough
 *       `/foo`    -> 307 `/en/foo`
 *       `/xx/foo` -> 307 `/en/xx/foo` (unknown prefix is treated as a pathname)
 *
 * `/admin` is deliberately NOT excluded by the matcher (it must run this
 * guard) but IS skipped inside — the staff panel is English-only and lives
 * outside the locale tree, so it must never be rewritten to `/en/admin`.
 * `/api` stays excluded so route handlers (incl. the revalidate webhook)
 * are untouched.
 */
export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // A broken percent code, as in `/en/%E0%A4%A`, would fail while it is decoded.
  // First, because it fails the same way under `/admin` and for a file.
  try {
    decodeURIComponent(pathname);
  } catch {
    // Not a rewrite: Next.js would still decode the original address.
    return NextResponse.redirect(new URL(`/${localeOf(pathname)}/not-found`, request.nextUrl));
  }

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (pathname === "/admin/login") {
      return NextResponse.next();
    }
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    if (!token) {
      if (ADMIN_DEV_MODE) {
        return NextResponse.next();
      }
      return NextResponse.redirect(new URL("/admin/login", request.nextUrl));
    }
    return NextResponse.next();
  }

  // A file with an encoded name, matched only for the check above.
  if (pathname.includes(".")) return NextResponse.next();

  return intlMiddleware(request);
}

/** The language an address starts with, else the default one. */
function localeOf(pathname: string) {
  const first = pathname.split("/")[1];
  return routing.locales.find((locale) => locale === first) ?? routing.defaultLocale;
}

export const config = {
  matcher: [
    // Skip internal paths, static assets and anything with a file extension.
    "/((?!api|trpc|_next|_vercel|.*\\..*).*)",
    // Except with a percent code: it can be broken, whatever comes after it.
    "/((?!api|trpc|_next|_vercel)[^%]*%.*)",
  ],
};
