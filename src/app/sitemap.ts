import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { legalNav, primaryNav } from "@/lib/config/site";
import { getJobs, getNews } from "@/lib/content";
import { resolveOrigin } from "@/lib/seo/metadata";
import { routing } from "@/i18n/routing";

/**
 * `/sitemap.xml` — one entry per page and language, each pointing at its
 * alternate language versions. The origin comes from the shared
 * `resolveOrigin()` helper (NEXT_PUBLIC_SITE_URL), never a hardcoded
 * domain.
 *
 * Built on request, because articles and roles come and go.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();

  const origin = resolveOrigin();
  // The same articles and roles exist in both languages.
  const [articles, jobs] = await Promise.all([
    getNews(routing.defaultLocale),
    getJobs(routing.defaultLocale),
  ]);
  const paths = [
    "",
    ...primaryNav.map(({ href }) => href),
    ...articles.map(({ slug }) => `/news/${encodeURIComponent(slug)}`),
    ...jobs.map(({ id }) => `/careers/${encodeURIComponent(id)}`),
    ...legalNav.map(({ href }) => href),
  ];

  return paths.flatMap((path) => {
    const languages = {
      ...Object.fromEntries(routing.locales.map((locale) => [locale, `${origin}/${locale}${path}`])),
      "x-default": `${origin}/${routing.defaultLocale}${path}`,
    };
    return routing.locales.map((locale) => ({
      url: `${origin}/${locale}${path}`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: path ? 0.8 : locale === routing.defaultLocale ? 1 : 0.9,
      alternates: { languages },
    }));
  });
}
