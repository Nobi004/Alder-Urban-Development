import { getTranslations } from "next-intl/server";

import { getContentPage } from "@/lib/api/pageResolver";
import { getPublishedNews } from "@/lib/api/repository";
import type { BandItem } from "@/components/sections/HomeBands";
import { HomeHero } from "@/components/sections/HomeHero";
import { CorporateIntro } from "@/components/sections/CorporateIntro";
import { HomeScenes } from "@/components/sections/HomeScenes";
import {
  HighlightsBand,
  NewsBand,
  ContactClosing,
} from "@/components/sections/HomeBands";

export const instant = false;

/** Most articles the band shows — beyond that the list gets noisy. */
const MAX_NEWS = 6;

/** Locale-formatted publish date (`12 Mar 2026` / `١٢ مارس ٢٠٢٦`). */
function formatNewsDate(iso: string | null, locale: string): string {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat(locale === "ar" ? "ar" : "en", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

/** One-line teaser for the news card. */
function excerptOf(body: string, max = 160): string {
  const clean = body.trim().replace(/\s+/g, " ");
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max).trimEnd()}…`;
}

/**
 * Homepage = hero + corporate intro + the three cinematic sector scenes +
 * two slim editorial bands + the cinematic closing.
 *
 * Content now comes from the FastAPI backend via `getContentPage` (which
 * reads `/api/v1/content`). When a block is published/unpublished/deleted,
 * FastAPI calls the revalidation webhook which revalidates both locales,
 * so the next server render picks up the change.
 *
 * The bands (highlights → news → contact) still use translation messages
 * for their headline/body copy — the news band additionally renders the
 * published articles from `GET /api/v1/news` when any exist.
 */
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Home" });

  // Fetch content from FastAPI; fall back to empty content (translations
  // provide the demo copy) when the backend is unreachable so the public
  // site never looks broken.
  let content;
  try {
    content = await getContentPage(locale);
  } catch {
    content = { hero: null, intro: null, sectorScenes: {} };
  }

  // Published news for the `#news` band. Unreachable backend or an empty
  // list → `newsItems` stays empty and the band renders its placeholder.
  let newsItems: BandItem[] = [];
  try {
    newsItems = (await getPublishedNews())
      .slice(0, MAX_NEWS)
      .map((article, index) => ({
        id: article.id || String(index),
        title: (locale === "ar" ? article.title_ar : article.title_en).trim(),
        date: formatNewsDate(article.published_at, locale),
        excerpt: excerptOf(
          locale === "ar" ? article.body_ar : article.body_en,
        ),
      }))
      .filter((item) => item.title !== "");
  } catch {
    newsItems = [];
  }

  const bandProps = (id: string) => ({
    id,
    labelledBy: `${id}-title`,
    headlineLines: [t(`${id}.headlineLine1`), t(`${id}.headlineLine2`)],
    body: t(`${id}.body`),
  });

  return (
    <>
      <HomeHero hero={content.hero} />
      <CorporateIntro intro={content.intro} />
      <HomeScenes scenes={content.sectorScenes} />

      {/* Registry order for the tail: highlights → news → contact. */}
      {["highlights", "news", "contact"].map((id) =>
        id === "highlights" ? (
          <HighlightsBand
            key={id}
            {...bandProps(id)}
            lines={[
              t("highlights.foodLine"),
              t("highlights.hospitalityLine"),
              t("highlights.fuelLine"),
            ]}
          />
        ) : id === "news" ? (
          <NewsBand key={id} {...bandProps(id)} items={newsItems} />
        ) : (
          <ContactClosing
            key={id}
            id={id}
            labelledBy={`${id}-title`}
            headlineLines={[
              t("contact.headlineLine1"),
              t("contact.headlineLine2"),
            ]}
            body={t("contact.body")}
            note={t("contact.note")}
          />
        ),
      )}
    </>
  );
}
