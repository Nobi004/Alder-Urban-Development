import { getTranslations } from "next-intl/server";

import { getContentPage } from "@/lib/api/pageResolver";
import { HomeHero } from "@/components/sections/HomeHero";
import { CorporateIntro } from "@/components/sections/CorporateIntro";
import { HomeScenes } from "@/components/sections/HomeScenes";
import {
  HighlightsBand,
  NewsBand,
  ContactClosing,
} from "@/components/sections/HomeBands";

export const instant = false;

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
 * for now — they can be migrated to content blocks in a later phase.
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
          <NewsBand key={id} {...bandProps(id)} />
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
