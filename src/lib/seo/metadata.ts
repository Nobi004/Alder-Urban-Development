import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { routing, type Locale } from "@/i18n/routing";
import { sectorNav, sectorPath, siteConfig, type SectorId } from "@/lib/config/site";
import { DEMO_CONTENT } from "@/lib/content/demo-mode";
import { sectorKeys } from "@/lib/content/sector";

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

interface PageMeta {
  /** Without the locale, e.g. `/sectors/hospitality`. */
  path: string;
  title: string;
  description: string;
  /** Shown when the page is shared. */
  image?: string | null;
}

/**
 * Locale-aware metadata for every page. Without `page` it is the homepage's.
 *
 * `alternates.languages` publishes hreflang pairs for both locales; the sitemap
 * repeats them. No `Link` response header does (`src/i18n/routing.ts`). The canonical
 * origin comes from NEXT_PUBLIC_SITE_URL — no domain is hardcoded.
 */
export async function createMetadata(locale: Locale, page?: PageMeta): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "Meta" });
  const origin = resolveOrigin();
  const path = page?.path ?? "";
  const languages: Record<string, string> = {
    en: `${origin}/en${path}`,
    ar: `${origin}/ar${path}`,
    "x-default": `${origin}/en${path}`,
  };
  const description = page?.description ?? t("description");
  const fullTitle = page ? `${page.title} | ${t("title")}` : t("title");

  return {
    metadataBase: new URL(origin),
    // The layout's template adds the company name to a page title.
    title: page ? page.title : { default: t("title"), template: t("titleTemplate") },
    description,
    alternates: {
      canonical: `/${locale}${path}`,
      languages,
    },
    openGraph: {
      type: "website",
      siteName: t("siteName"),
      title: fullTitle,
      description,
      url: `/${locale}${path}`,
      locale: locale === "ar" ? "ar_SA" : "en_US",
      alternateLocale: locale === "ar" ? ["en_US"] : ["ar_SA"],
      ...(page?.image && { images: [page.image] }),
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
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

/** Metadata of a sector's page. An unknown language gets none: its page is a 404. */
export async function createSectorMetadata(locale: string, sector: SectorId): Promise<Metadata> {
  if (!hasLocale(routing.locales, locale)) return {};
  const [nav, pages] = await Promise.all([
    getTranslations({ locale, namespace: "Nav" }),
    getTranslations({ locale, namespace: "SectorPages" }),
  ]);
  const item = sectorNav.find(({ section }) => section === sector);
  return createMetadata(locale, {
    path: sectorPath(sector),
    title: item ? nav(item.labelKey) : "",
    description: pages(`${sectorKeys[sector]}.description`),
  });
}

/** Metadata of a company page: its texts in `Pages`, its address is its name. */
export async function createCompanyMetadata(
  locale: string,
  page: "about" | "news" | "careers" | "contact",
): Promise<Metadata> {
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Pages" });
  return createMetadata(locale, {
    path: `/${page}`,
    title: t(`${page}.title`),
    description: t(`${page}.description`),
  });
}

/** Metadata of a legal page. */
export async function createLegalMetadata(
  locale: string,
  page: "privacy" | "terms",
): Promise<Metadata> {
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Pages.legal" });
  return createMetadata(locale, {
    path: `/${page}`,
    title: t(`${page}Title`),
    description: t(`${page}Description`),
  });
}
