import { defineRouting } from "next-intl/routing";

/**
 * Single source of truth for locale-based routing.
 *
 * `localeDetection: false` + `localePrefix: 'always'` gives a deterministic,
 * cacheable canonical URL scheme: `/` always redirects to `/en`, and the
 * locale is taken from the URL only (no cookie / Accept-Language negotiation).
 * The locale cookie is disabled because nothing reads it.
 *
 * `alternateLinks: false`: each page's metadata and the sitemap already name its
 * other language. The `Link` header would add an `x-default` without a locale,
 * which is a redirect and contradicts theirs.
 */
export const routing = defineRouting({
  locales: ["en", "ar"],
  defaultLocale: "en",
  localePrefix: "always",
  localeDetection: false,
  localeCookie: false,
  alternateLinks: false,
});

export type Locale = (typeof routing.locales)[number];

export const localeDirection: Record<Locale, "ltr" | "rtl"> = {
  en: "ltr",
  ar: "rtl",
};
