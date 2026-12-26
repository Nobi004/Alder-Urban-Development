import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { localeDirection, routing } from "@/i18n/routing";
import { fontVariables } from "@/lib/fonts";
import { createMetadata } from "@/lib/seo/metadata";
import { SkipLink } from "@/components/layout/SkipLink";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { PageFade } from "@/components/motion/PageFade";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import "../globals.css";
import "@/styles/print.css";

/**
 * Prerenders `/en` and `/ar`. Required because the project runs with
 * `cacheComponents` — every root parameter must have at least one value.
 */
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    return {};
  }
  return createMetadata(locale);
}

/**
 * Root layout — there is intentionally no `app/layout.tsx` above it.
 * `app/[locale]` is the top-most segment, which makes `locale` a *root*
 * parameter readable via `next/root-params`, and lets `<html>` carry the
 * correct `lang` and `dir` for each language.
 */
export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const dir = localeDirection[locale];
  // Only what browser code reads. The rest reaches the page as finished HTML.
  const { A11y, Nav } = await getMessages();

  return (
    <html
      lang={locale}
      dir={dir}
      className={`${fontVariables} h-full`}
    >
      <body className="flex min-h-full flex-col">
        <NextIntlClientProvider locale={locale} messages={{ A11y, Nav }}>
          <SmoothScroll />
          <PageFade />
          <SkipLink />
          <SiteHeader />
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
