import { getTranslations } from "next-intl/server";
import { homeSections } from "@/lib/config/site";
import { HomeHero } from "@/components/sections/HomeHero";
import { CorporateIntro } from "@/components/sections/CorporateIntro";
import { SectionShell } from "@/components/sections/SectionShell";

/**
 * Homepage = hero + the ordered section architecture declared in
 * `src/lib/config/site.ts`.
 *
 * `intro` has been promoted to a real editorial spread; every other slot
 * still renders through `SectionShell` with an explicit note that its content
 * arrives in a later milestone. The index passed to each shell is its
 * position in the registry, so numbering stays continuous across the swap.
 */
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Home" });

  return (
    <>
      <HomeHero />

      {homeSections.map((section, index) =>
        section.id === "intro" ? (
          <CorporateIntro key={section.id} />
        ) : (
          <SectionShell
            key={section.id}
            id={section.id}
            index={index + 1}
            title={t(`sections.${section.titleKey}`)}
            placeholder={t("placeholder")}
          />
        ),
      )}
    </>
  );
}
