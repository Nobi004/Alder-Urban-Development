import type { MetadataRoute } from "next";

import { resolveOrigin } from "@/lib/seo/metadata";

/**
 * `/robots.txt` — allow public pages, keep the staff panel and internal
 * API out of the index, and advertise the sitemap. Origin comes from the
 * shared `resolveOrigin()` helper (NEXT_PUBLIC_SITE_URL).
 */
export default function robots(): MetadataRoute.Robots {
  const origin = resolveOrigin();

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/"],
    },
    sitemap: `${origin}/sitemap.xml`,
  };
}
