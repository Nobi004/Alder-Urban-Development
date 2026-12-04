import { getTranslations } from "next-intl/server";
import { HeroMedia } from "@/components/media/HeroMedia";
import { HeroScene } from "./HeroScene";

/**
 * Server half of the hero.
 *
 * Owns translation and the media slot; hands plain strings plus the
 * server-rendered media subtree to `HeroScene`, which owns the markup that
 * GSAP needs a DOM handle on. Keeping the copy here means the RSC payload
 * carries five short strings rather than the whole `Home` namespace.
 */
export async function HomeHero() {
  const t = await getTranslations("Home");

  return (
    <HeroScene
      eyebrow={t("hero.eyebrow")}
      headlineLines={[
        t("hero.headlineLine1"),
        t("hero.headlineLine2"),
        t("hero.headlineLine3"),
      ]}
      statement={t("hero.statement")}
      subtitle={t("hero.subtitle")}
      scrollLabel={t("hero.scroll")}
      media={<HeroMedia />}
    />
  );
}
