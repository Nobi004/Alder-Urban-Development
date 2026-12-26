import { getTranslations } from "next-intl/server";

import type { HeroContent } from "@/lib/api/content";
import { HeroMedia } from "@/components/media/HeroMedia";
import { HeroScene } from "./HeroScene";

/**
 * Server half of the hero.
 *
 * Receives typed hero content (from the API repository) and hands plain
 * strings plus the server-rendered media subtree to `HeroScene`, which owns
 * the markup that GSAP needs a DOM handle on. Keeping the copy here means
 * the RSC payload carries five short strings rather than the whole `Home`
 * namespace.
 *
 * A field that is not published, or published empty, uses the messages.
 */
export async function HomeHero({ hero }: { hero: HeroContent | null }) {
  const [t, actions] = await Promise.all([getTranslations("Home"), getTranslations("Actions")]);
  const headline = hero?.headlineLines.filter(Boolean) ?? [];

  return (
    <HeroScene
      eyebrow={hero?.eyebrow || t("hero.eyebrow")}
      headlineLines={
        headline.length > 0
          ? headline
          : [t("hero.headlineLine1"), t("hero.headlineLine2"), t("hero.headlineLine3")]
      }
      statement={hero?.statement || t("hero.statement")}
      subtitle={hero?.subtitle || t("hero.subtitle")}
      scrollLabel={hero?.scrollLabel || t("hero.scroll")}
      sectorsLabel={actions("exploreSectors")}
      contactLabel={actions("contactUs")}
      media={<HeroMedia />}
    />
  );
}
