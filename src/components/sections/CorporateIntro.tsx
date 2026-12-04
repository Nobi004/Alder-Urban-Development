import { getTranslations } from "next-intl/server";
import { sectorNav } from "@/lib/config/site";
import { IntroScene, type IntroSector } from "./IntroScene";

/**
 * Server half of the corporate introduction.
 *
 * Resolves both message namespaces here so `IntroScene` receives plain
 * strings and stays a pure view + motion component.
 */
export async function CorporateIntro() {
  const [t, nav] = await Promise.all([
    getTranslations("Home"),
    getTranslations("Nav"),
  ]);

  const sectors: IntroSector[] = sectorNav.map((item) => ({
    hash: item.hash,
    label: nav(item.labelKey),
  }));

  return (
    <IntroScene
      label={t("intro.label")}
      headlineLines={[t("intro.headlineLine1"), t("intro.headlineLine2")]}
      lead={t("intro.lead")}
      body={t("intro.body")}
      indexLabel={t("intro.indexLabel")}
      sectors={sectors}
    />
  );
}
