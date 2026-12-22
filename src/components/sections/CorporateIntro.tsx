import { getTranslations } from "next-intl/server";

import type { IntroContent } from "@/lib/api/content";
import { sectorNav } from "@/lib/config/site";
import { IntroScene, type IntroSector } from "./IntroScene";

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
