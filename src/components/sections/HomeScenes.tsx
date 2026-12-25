import { GoldThread } from "@/components/motion/GoldThread";
import { getTranslations } from "next-intl/server";

import type { SectorSceneContent } from "@/lib/api/content";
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
 * messages and demo data when no published block exists.
 *
 * Every string is resolved here so the scene files hold layout and
 * motion only. The demo chip renders wherever sample content appears.
 */
export async function HomeScenes({
  scenes,
}: {
  scenes: Record<string, SectorSceneContent | null>;
}) {
  const [t, demo] = await Promise.all([
    getTranslations("Home"),
    getTranslations("Demo"),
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
    if (content) return content;
    // Fallback to translations + the demo sample lists
    const block = rawSectorContent[sector] ?? {};
    return {
      headlineLines: [
        pick(block, "headlineLine1"),
        pick(block, "headlineLine2"),
      ],
      lead: pick(block, "lead"),
      body: pick(block, "body"),
      categoriesTitle: pick(block, "categoriesTitle"),
      amenitiesTitle: pick(block, "amenitiesTitle"),
      roomsTitle: pick(block, "roomsTitle"),
      servicesTitle: pick(block, "servicesTitle"),
      experienceTitle: pick(block, "experienceTitle"),
      galleryTitle: pick(block, "galleryTitle"),
      ...demoLists[sector],
    };
  };

  const foodScene = resolveScene("food", scenes["food"]);
  const hospScene = resolveScene("hospitality", scenes["hospitality"]);
  const fuelScene = resolveScene("fuel", scenes["fuel"]);

  /**
   * Filmstrip stills for the food scene — demo content only on the
   * fallback path (a published block never carries gallery data), with
   * alt text resolved from the same message namespace as the lists.
   */
  const foodGalleryItems = scenes["food"]
    ? []
    : foodGallery.map((item) => ({
        src: item.src,
        alt: pick(rawSectorContent.food, item.altKey),
      }));

  return (
    <>
      <FoodScene
        content={foodScene}
        copy={rawSectorContent.food}
        demoLabel={demo("label")}
        gallery={{
          items: foodGalleryItems,
          previousLabel: demo("galleryPrevious"),
          nextLabel: demo("galleryNext"),
          statusTemplate: demo.raw("galleryStatus"),
          dragLabel: demo("galleryDrag"),
        }}
      />
      <GoldThread />
      <HospitalityScene
        content={hospScene}
        copy={rawSectorContent.hospitality}
        demoLabel={demo("label")}
      />
      <GoldThread />
      <FuelScene
        content={fuelScene}
        copy={rawSectorContent.fuel}
        demoLabel={demo("label")}
      />
    </>
  );
}
