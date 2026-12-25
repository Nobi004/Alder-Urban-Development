import { getTranslations } from "next-intl/server";

import type { IntroContent } from "@/lib/api/content";
import { sceneMedia, sectorNav, type SectionId } from "@/lib/config/site";
import { IntroScene, type IntroSector } from "./IntroScene";

/** The still shown for each sector in the index. */
const SECTOR_IMAGES: Partial<Record<SectionId, string>> = {
  "food-supply-chain": sceneMedia.food.poster,
  hospitality: sceneMedia.hospitality.poster,
  "fuel-stations": sceneMedia.fuel.poster,
};

/**
 * Server half of the corporate introduction.
 *
 * Receives typed intro content (from the API repository) plus navigation
 * labels from translations. Falls back to translation messages when no
 * published intro block exists.
 */
export async function CorporateIntro({ intro }: { intro: IntroContent | null }) {
  const t = await getTranslations("Home");
  const nav = await getTranslations("Nav");

  const sectors: IntroSector[] = sectorNav.map((item) => ({
    hash: item.hash,
    label: nav(item.labelKey),
    image: SECTOR_IMAGES[item.section] ?? sceneMedia.food.poster,
  }));

  return (
    <IntroScene
      label={intro?.label ?? t("intro.label")}
      headlineLines={
        intro?.headlineLines ?? [
          t("intro.headlineLine1"),
          t("intro.headlineLine2"),
        ]
      }
      lead={intro?.lead ?? t("intro.lead")}
      body={intro?.body ?? t("intro.body")}
      indexLabel={intro?.indexLabel ?? t("intro.indexLabel")}
      sectors={sectors}
    />
  );
}
