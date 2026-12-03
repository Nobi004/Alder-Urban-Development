import { getTranslations } from "next-intl/server";
import { homeSections } from "@/lib/config/site";
import { HomeHero } from "@/components/sections/HomeHero";
import { SectionShell } from "@/components/sections/SectionShell";

/**
 * Homepage = hero + the ordered section architecture declared in
 * `src/lib/config/site.ts`.
 *
 * Nothing here is filled with placeholder marketing copy: each slot renders
 * its landmark, heading and an explicit note that content arrives in the
 * next milestone.
 */
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Home" });

  return (
    <>
      <HomeHero />

      {homeSections.map((section, index) => (
        <SectionShell
          key={section.id}
          id={section.id}
          index={index + 1}
          title={t(`sections.${section.titleKey}`)}
          placeholder={t("placeholder")}
        />
      ))}
    </>
  );
}
