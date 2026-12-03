import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

/**
 * Next.js 16 renamed the `middleware` file convention to `proxy`.
 * next-intl's locale middleware is mounted here unchanged.
 *
 * Behaviour with the routing config above:
 *   `/`       -> 307 `/en`   (deterministic, no browser-language detection)
 *   `/ar`     -> passthrough
 *   `/foo`    -> 307 `/en/foo`
 *   `/xx/foo` -> 307 `/en/xx/foo` (unknown prefix is treated as a pathname)
 */
export default createMiddleware(routing);

export const config = {
  // Skip internal paths, static assets and anything with a file extension.
  matcher: "/((?!api|trpc|_next|_vercel|.*\\..*).*)",
};
