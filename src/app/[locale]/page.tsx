import { getTranslations } from "next-intl/server";

import { getContentPage } from "@/lib/api/pageResolver";
import { JourneyFilm, type JourneyShot } from "@/components/journey/JourneyFilm";
import { HomeHero } from "@/components/sections/HomeHero";
import { CorporateIntro } from "@/components/sections/CorporateIntro";
import { HomeScenes } from "@/components/sections/HomeScenes";
import { WhyAlder } from "@/components/sections/WhyAlder";
import { NewsSection } from "@/components/sections/NewsSection";
import { CareersSection } from "@/components/sections/CareersSection";
import { ContactSection } from "@/components/sections/ContactSection";

export const instant = false;

/**
 * The homepage. Light sections are for reading, dark ones for pictures and
 * film. Every section fills its own gaps (see `src/lib/content/`), so the page
 * is complete when the backend is off or has little published.
 */
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  const journey = await getTranslations({ locale, namespace: "Journey" });

  let content;
  try {
    content = await getContentPage(locale);
  } catch {
    content = { hero: null, intro: null, sectorScenes: {} };
  }

  return (
    <>
      <HomeHero hero={content.hero} />
      <CorporateIntro intro={content.intro} />
      <JourneyFilm
        id="journey"
        title={journey("title")}
        skip={{ label: journey("skip"), href: "#food-supply-chain" }}
        shots={journey.raw("shots") as JourneyShot[]}
      />
      <HomeScenes scenes={content.sectorScenes} />
      <WhyAlder />
      <NewsSection />
      <CareersSection />
      <ContactSection />
    </>
  );
}
