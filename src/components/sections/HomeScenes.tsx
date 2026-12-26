import { getTranslations } from "next-intl/server";

import type { SectorSceneContent } from "@/lib/api/content";
import { pick } from "@/lib/content/pick";
import { resolveSectorScene } from "@/lib/content/sector";
import { foodGallery } from "@/lib/demo";
import { FoodScene } from "./food/FoodScene";
import { FuelScene } from "./fuel/FuelScene";
import { HospitalityScene } from "./hospitality/HospitalityScene";

/**
 * Server half of the three sector scenes.
 *
 * Receives typed sector scene content (from the API repository) keyed by
 * sector ("food", "hospitality", "fuel"). Falls back to translation
 * messages and, while demo content is on, the demo lists. A published field
 * that is empty is filled the same way.
 *
 * Every string is resolved here so the scene files hold layout only.
 */
export async function HomeScenes({
  scenes,
}: {
  scenes: Record<string, SectorSceneContent | null>;
}) {
  const [t, controls, actions] = await Promise.all([
    getTranslations("Home"),
    getTranslations("Gallery"),
    getTranslations("Actions"),
  ]);

  const rawSectorContent: Record<string, Record<string, unknown>> = {
    food: t.raw("sectors.food") as Record<string, unknown>,
    hospitality: t.raw("sectors.hospitality") as Record<string, unknown>,
    fuel: t.raw("sectors.fuel") as Record<string, unknown>,
  };

  const foodScene = resolveSectorScene("food", rawSectorContent.food, scenes["food"]);
  const hospScene = resolveSectorScene(
    "hospitality",
    rawSectorContent.hospitality,
    scenes["hospitality"],
  );
  const fuelScene = resolveSectorScene("fuel", rawSectorContent.fuel, scenes["fuel"]);

  // A published block has no pictures of its own, so these always show.
  const foodPictures = foodGallery.map((item) => ({
    src: item.src,
    clip: item.clip,
    phoneClip: item.phoneClip,
    title: pick(rawSectorContent.food, item.titleKey),
    alt: pick(rawSectorContent.food, item.altKey),
  }));

  return (
    <>
      <FoodScene
        content={foodScene}
        copy={rawSectorContent.food}
        moreLabel={actions("moreFood")}
        gallery={{
          items: foodPictures,
          previousLabel: controls("previous"),
          nextLabel: controls("next"),
          playLabel: controls("play"),
          pauseLabel: controls("pause"),
          statusTemplate: controls.raw("status"),
          dragLabel: controls("drag"),
        }}
      />
      <HospitalityScene
        content={hospScene}
        copy={rawSectorContent.hospitality}
        moreLabel={actions("moreHospitality")}
      />
      <FuelScene
        content={fuelScene}
        copy={rawSectorContent.fuel}
        moreLabel={actions("moreFuel")}
      />
    </>
  );
}
