import type { SectorId } from "@/lib/config/site";
import { parseSectorSceneContent, type SectorSceneContent } from "@/lib/api/content";
import { getContentBlock } from "@/lib/api/repository";
import {
  foodCategories,
  fuelExperience,
  fuelServices,
  hospitalityAmenities,
  hospitalityRooms,
} from "@/lib/demo";
import { DEMO_CONTENT } from "./demo-mode";
import { pick } from "./pick";

/** The sector's name in the content blocks and in the messages. */
export type SectorKey = "food" | "hospitality" | "fuel";

export const sectorKeys: Record<SectorId, SectorKey> = {
  "food-supply-chain": "food",
  hospitality: "hospitality",
  "fuel-stations": "fuel",
};

/** Ids and message keys only, so every text comes from the messages. */
const demoLists: Record<
  SectorKey,
  Pick<SectorSceneContent, "categories" | "amenities" | "rooms" | "services" | "experience">
> = {
  food: { categories: [...foodCategories] },
  hospitality: { amenities: [...hospitalityAmenities], rooms: [...hospitalityRooms] },
  fuel: { services: [...fuelServices], experience: [...fuelExperience] },
};

/**
 * A sector's published content. What is not published, or published empty, is
 * filled from the messages and, while demo content is on, the demo lists.
 */
export function resolveSectorScene(
  key: SectorKey,
  copy: Record<string, unknown>,
  content: SectorSceneContent | null,
): SectorSceneContent {
  const fallback: SectorSceneContent = {
    headlineLines: [pick(copy, "headlineLine1"), pick(copy, "headlineLine2")],
    lead: pick(copy, "lead"),
    body: pick(copy, "body"),
    categoriesTitle: pick(copy, "categoriesTitle"),
    amenitiesTitle: pick(copy, "amenitiesTitle"),
    roomsTitle: pick(copy, "roomsTitle"),
    servicesTitle: pick(copy, "servicesTitle"),
    experienceTitle: pick(copy, "experienceTitle"),
    galleryTitle: pick(copy, "galleryTitle"),
    ...(DEMO_CONTENT ? demoLists[key] : {}),
  };
  const published = Object.entries(content ?? {}).filter(([, value]) =>
    Array.isArray(value) ? value.some(Boolean) : Boolean(value),
  );
  return { ...fallback, ...Object.fromEntries(published) };
}

/** One sector's content for its own page. Complete when the backend is off. */
export async function getSectorScene(
  key: SectorKey,
  copy: Record<string, unknown>,
  locale: string,
): Promise<SectorSceneContent> {
  let content: SectorSceneContent | null = null;
  try {
    const block = await getContentBlock("sector_scene", key, locale);
    content = block ? parseSectorSceneContent(block.content) : null;
  } catch {
    // The backend is off or failing: the fallback fills the page.
  }
  return resolveSectorScene(key, copy, content);
}
