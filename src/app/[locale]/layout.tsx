import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import {
  Cormorant_Garamond,
  IBM_Plex_Sans_Arabic,
  Manrope,
} from "next/font/google";
import { localeDirection, routing } from "@/i18n/routing";
import { createMetadata } from "@/lib/seo/metadata";
import { SkipLink } from "@/components/layout/SkipLink";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import "../globals.css";

/*
 * Provisional type pairing — see `src/styles/tokens.css`.
 *   Latin display : Cormorant Garamond (editorial serif)
 *   Latin text    : Manrope (neutral grotesque)
 *   Arabic        : IBM Plex Sans Arabic, swapped in for *both* roles under
 *                   `[dir="rtl"]` so Arabic never falls back to a Latin face.
 * Replace these three definitions when the brand typography is supplied.
 */
const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  weight: ["300", "400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-cormorant",
  display: "swap",
});

const arabicPlex = IBM_Plex_Sans_Arabic({
  weight: ["300", "400", "500", "600"],
  subsets: ["arabic", "latin"],
  variable: "--font-arabic-plex",
  display: "swap",
});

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
  const messages = await getMessages();

  return (
    <html
      lang={locale}
      dir={dir}
      className={`${manrope.variable} ${cormorant.variable} ${arabicPlex.variable} h-full`}
    >
      <body className="flex min-h-full flex-col">
        <NextIntlClientProvider locale={locale} messages={messages}>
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
