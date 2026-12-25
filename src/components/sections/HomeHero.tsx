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
 * Falls back to translation messages when no published hero block exists.
 */
export async function HomeHero({ hero }: { hero: HeroContent | null }) {
  const t = await getTranslations("Home");

  const eyebrow = hero?.eyebrow ?? t("hero.eyebrow");
  const headlineLines = hero?.headlineLines ?? [
    t("hero.headlineLine1"),
    t("hero.headlineLine2"),
    t("hero.headlineLine3"),
  ];
  const statement = hero?.statement ?? t("hero.statement");
  const subtitle = hero?.subtitle ?? t("hero.subtitle");
  const scrollLabel = hero?.scrollLabel ?? t("hero.scroll");

  return (
    <HeroScene
      eyebrow={eyebrow}
      headlineLines={headlineLines}
      statement={statement}
      subtitle={subtitle}
      scrollLabel={scrollLabel}
      media={<HeroMedia />}
    />
  );
}
