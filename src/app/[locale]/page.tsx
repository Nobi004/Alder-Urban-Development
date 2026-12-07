import { getTranslations } from "next-intl/server";
import { homeSections } from "@/lib/config/site";
import { HomeHero } from "@/components/sections/HomeHero";
import { CorporateIntro } from "@/components/sections/CorporateIntro";
import { HomeScenes } from "@/components/sections/HomeScenes";
import {
  HighlightsBand,
  NewsBand,
  ContactClosing,
} from "@/components/sections/HomeBands";

/**
 * Homepage = hero + corporate intro + the three cinematic sector scenes +
 * two slim editorial bands + the cinematic closing.
 *
 * The order comes from the `homeSections` registry in `src/lib/config/site.ts`;
 * this file only decides which component renders which slot. The three
 * sectors render together (one server round-trip for their shared
 * translations) and keep the registry's order inside `HomeScenes`.
 */
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Home" });

  const bandProps = (id: string) => ({
    id,
    labelledBy: `${id}-title`,
    headlineLines: [t(`${id}.headlineLine1`), t(`${id}.headlineLine2`)],
    body: t(`${id}.body`),
  });

  return (
    <>
      <HomeHero />
      <CorporateIntro />
      <HomeScenes />

      {/* Registry order for the tail: highlights → news → contact. */}
      {homeSections
        .filter((section) =>
          ["highlights", "news", "contact"].includes(section.id),
        )
        .map((section) =>
          section.id === "highlights" ? (
            <HighlightsBand
              key={section.id}
              {...bandProps(section.id)}
              lines={[
                t("highlights.foodLine"),
                t("highlights.hospitalityLine"),
                t("highlights.fuelLine"),
              ]}
            />
          ) : section.id === "news" ? (
            <NewsBand
              key={section.id}
              {...bandProps(section.id)}
            />
          ) : (
            <ContactClosing
              key={section.id}
              id={section.id}
              labelledBy={`${section.id}-title`}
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
