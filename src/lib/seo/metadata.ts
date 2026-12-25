import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { routing, type Locale } from "@/i18n/routing";
import { siteConfig } from "@/lib/config/site";
import { DEMO_CONTENT } from "@/lib/content/demo-mode";

/**
 * Canonical origin for SEO surfaces — `NEXT_PUBLIC_SITE_URL` when set,
 * otherwise the configured default. Exported for `sitemap.ts` / `robots.ts`
 * so no origin is ever hardcoded twice.
 */
export function resolveOrigin(): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL;
  if (fromEnv && /^https?:\/\//.test(fromEnv)) {
    return fromEnv.replace(/\/$/, "");
  }
  return siteConfig.defaultOrigin;
}

/**
 * Locale-aware metadata for every page.
 *
 * `alternates.languages` publishes hreflang pairs for both locales, and the
 * next-intl proxy mirrors them onto the `Link` response header. The canonical
 * origin comes from NEXT_PUBLIC_SITE_URL — no domain is hardcoded.
 */
export async function createMetadata(locale: Locale): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "Meta" });
  const origin = resolveOrigin();
  const languages: Record<string, string> = {
    en: `${origin}/en`,
    ar: `${origin}/ar`,
    "x-default": `${origin}/en`,
  };

  return {
    metadataBase: new URL(origin),
    title: {
      default: t("title"),
      template: t("titleTemplate"),
    },
    description: t("description"),
    alternates: {
      canonical: `/${locale}`,
      languages,
    },
    openGraph: {
      type: "website",
      siteName: t("siteName"),
      title: t("title"),
      description: t("description"),
      url: `/${locale}`,
      locale: locale === "ar" ? "ar_SA" : "en_US",
      alternateLocale: locale === "ar" ? ["en_US"] : ["ar_SA"],
    },
    twitter: {
      card: "summary_large_image",
      title: t("title"),
      description: t("description"),
    },
    // Invented content must not reach search results. `robots.txt` still allows
    // crawling: a crawler that may not read the page would not see this.
    robots: {
      index: !DEMO_CONTENT,
      follow: !DEMO_CONTENT,
    },
  };
}

/** Absolute URL helper for structured data and Open Graph images later on. */
export function absoluteUrl(pathname: string): string {
  return `${resolveOrigin()}${pathname}`;
}

export const supportedLocales = routing.locales;
