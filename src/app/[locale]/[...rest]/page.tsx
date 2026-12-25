import { notFound } from "next/navigation";

/**
 * Catch-all for any path under a locale that no route matches.
 *
 * Unmatched URLs would otherwise fall through to the framework's default
 * English 404 (outside the locale layout, so without site chrome). Throwing
 * `notFound()` here hands the render to `app/[locale]/not-found.tsx`, which
 * sits inside the locale layout and renders in the right language.
 */
export default function UnmatchedPathPage() {
  notFound();
}
