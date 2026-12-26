import { getTranslations } from "next-intl/server";

import type { SectorSceneContent } from "@/lib/api/content";
import { DEMO_CONTENT } from "@/lib/content";
import {
  foodCategories,
  foodGallery,
  hospitalityAmenities,
  hospitalityRooms,
  fuelServices,
  fuelExperience,
} from "@/lib/demo";
import { FoodScene } from "./food/FoodScene";
import { FuelScene } from "./fuel/FuelScene";
import { HospitalityScene } from "./hospitality/HospitalityScene";
import { pick } from "./sectorContent";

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
  const [t, controls] = await Promise.all([
    getTranslations("Home"),
    getTranslations("Gallery"),
  ]);

  const rawSectorContent: Record<string, Record<string, unknown>> = {
    food: t.raw("sectors.food") as Record<string, unknown>,
    hospitality: t.raw("sectors.hospitality") as Record<string, unknown>,
    fuel: t.raw("sectors.fuel") as Record<string, unknown>,
  };

  /**
   * Structure-only demo lists for the fallback path — ids and message-key
   * suffixes only, so every string still resolves from `messages/*.json`
   * (EN and AR alike). Shapes match `SectorSceneContent` exactly.
   */
  const demoLists: Partial<
    Record<
      string,
      Pick<
        SectorSceneContent,
        "categories" | "amenities" | "rooms" | "services" | "experience"
      >
    >
  > = {
    food: { categories: [...foodCategories] },
    hospitality: {
      amenities: [...hospitalityAmenities],
      rooms: [...hospitalityRooms],
    },
    fuel: { services: [...fuelServices], experience: [...fuelExperience] },
  };

  const resolveScene = (
    sector: string,
    content: SectorSceneContent | null,
  ): SectorSceneContent => {
    const block = rawSectorContent[sector] ?? {};
    const fallback: SectorSceneContent = {
      headlineLines: [pick(block, "headlineLine1"), pick(block, "headlineLine2")],
      lead: pick(block, "lead"),
      body: pick(block, "body"),
      categoriesTitle: pick(block, "categoriesTitle"),
      amenitiesTitle: pick(block, "amenitiesTitle"),
      roomsTitle: pick(block, "roomsTitle"),
      servicesTitle: pick(block, "servicesTitle"),
      experienceTitle: pick(block, "experienceTitle"),
      galleryTitle: pick(block, "galleryTitle"),
      ...(DEMO_CONTENT ? demoLists[sector] : {}),
    };
    const published = Object.entries(content ?? {}).filter(([, value]) =>
      Array.isArray(value) ? value.some(Boolean) : Boolean(value),
    );
    return { ...fallback, ...Object.fromEntries(published) };
  };

  const foodScene = resolveScene("food", scenes["food"]);
  const hospScene = resolveScene("hospitality", scenes["hospitality"]);
  const fuelScene = resolveScene("fuel", scenes["fuel"]);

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
      <HospitalityScene content={hospScene} copy={rawSectorContent.hospitality} />
      <FuelScene content={fuelScene} copy={rawSectorContent.fuel} />
    </>
  );
}
