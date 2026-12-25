import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";

import { resolveOrigin } from "@/lib/seo/metadata";
import { routing } from "@/i18n/routing";

/**
 * `/sitemap.xml` — one entry per locale homepage, each pointing at its
 * alternate language versions. The origin comes from the shared
 * `resolveOrigin()` helper (NEXT_PUBLIC_SITE_URL), never a hardcoded
 * domain.
 *
 * `use cache` + `cacheLife("max")` keeps it prerendered under Cache
 * Components instead of regenerated on every request.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("max");

  const origin = resolveOrigin();
  const languages = Object.fromEntries(
    routing.locales.map((locale) => [locale, `${origin}/${locale}`]),
  ) as Record<string, string>;

  return routing.locales.map((locale) => ({
    url: `${origin}/${locale}`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: locale === routing.defaultLocale ? 1 : 0.9,
    alternates: {
      languages: { ...languages, "x-default": `${origin}/${routing.defaultLocale}` },
    },
  }));
}
