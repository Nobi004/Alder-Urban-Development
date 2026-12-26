/**
 * Typed content models extracted from raw content block JSON.
 *
 * A content block's `content` field is a JSON object. These models define
 * the expected shape per block type so components receive typed data.
 * Unknown/missing fields resolve to safe defaults (empty strings, empty
 * arrays) so the public site never crashes when a block is partially filled.
 */

export interface HeroContent {
  eyebrow: string;
  headlineLines: string[];
  statement: string;
  subtitle: string;
  scrollLabel: string;
}

export interface IntroContent {
  label: string;
  headlineLines: string[];
  lead: string;
  body: string;
  indexLabel: string;
}

export interface SectorSceneContent {
  headlineLines: string[];
  lead: string;
  body: string;
  categoriesTitle?: string;
  categories?: { id: string; labelKey: string; blurbKey: string }[];
  amenitiesTitle?: string;
  amenities?: { id: string; labelKey: string }[];
  roomsTitle?: string;
  rooms?: {
    id: string;
    nameKey: string;
    descKey: string;
    /** Only the demo rooms carry a picture; published blocks have no field for it. */
    image?: string;
    imageAltKey?: string;
    amenityIds?: readonly string[];
  }[];
  servicesTitle?: string;
  services?: { id: string; labelKey: string; blurbKey: string }[];
  experienceTitle?: string;
  experience?: { id: string; textKey: string }[];
  galleryTitle?: string;
}

export interface ContentPage {
  hero: HeroContent | null;
  intro: IntroContent | null;
  sectorScenes: Record<string, SectorSceneContent | null>;
}

const EMPTY_STRINGS: string[] = [];

function asStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((v): v is string => typeof v === "string");
  return EMPTY_STRINGS;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

/** Resolve a dotted key path inside a raw content object. */
function pick(block: Record<string, unknown>, path: string): unknown {
  const value = path.split(".").reduce<unknown>(
    (node, key) => (node as Record<string, unknown>)?.[key],
    block,
  );
  return value;
}

/** Parse a hero block's `content` JSON into typed fields. */
export function parseHeroContent(raw: unknown): HeroContent {
  const block = asRecord(raw);
  return {
    eyebrow: asString(pick(block, "eyebrow")),
    headlineLines: asStringArray(pick(block, "headlineLines")).slice(0, 3),
    statement: asString(pick(block, "statement")),
    subtitle: asString(pick(block, "subtitle")),
    scrollLabel: asString(pick(block, "scrollLabel")),
  };
}

/** Parse an intro block's `content` JSON into typed fields. */
export function parseIntroContent(raw: unknown): IntroContent {
  const block = asRecord(raw);
  return {
    label: asString(pick(block, "label")),
    headlineLines: asStringArray(pick(block, "headlineLines")).slice(0, 2),
    lead: asString(pick(block, "lead")),
    body: asString(pick(block, "body")),
    indexLabel: asString(pick(block, "indexLabel")),
  };
}

/** Parse a sector scene block's `content` JSON into typed fields. */
export function parseSectorSceneContent(raw: unknown): SectorSceneContent {
  const block = asRecord(raw);
  return {
    headlineLines: asStringArray(pick(block, "headlineLines")).slice(0, 2),
    lead: asString(pick(block, "lead")),
    body: asString(pick(block, "body")),
    categoriesTitle: asString(pick(block, "categoriesTitle")),
    categories: (Array.isArray(pick(block, "categories"))
      ? (pick(block, "categories") as unknown[])
      : []
    ).map((item, index) => ({
      id: String(index),
      labelKey: asString((item as Record<string, unknown>)?.labelKey),
      blurbKey: asString((item as Record<string, unknown>)?.blurbKey),
    })),
    amenitiesTitle: asString(pick(block, "amenitiesTitle")),
    amenities: (Array.isArray(pick(block, "amenities"))
      ? (pick(block, "amenities") as unknown[])
      : []
    ).map((item, index) => ({
      id: String(index),
      labelKey: asString((item as Record<string, unknown>)?.labelKey),
    })),
    roomsTitle: asString(pick(block, "roomsTitle")),
    rooms: (Array.isArray(pick(block, "rooms"))
      ? (pick(block, "rooms") as unknown[])
      : []
    ).map((item, index) => ({
      id: String(index),
      nameKey: asString((item as Record<string, unknown>)?.nameKey),
      descKey: asString((item as Record<string, unknown>)?.descKey),
    })),
    servicesTitle: asString(pick(block, "servicesTitle")),
    services: (Array.isArray(pick(block, "services"))
      ? (pick(block, "services") as unknown[])
      : []
    ).map((item, index) => ({
      id: String(index),
      labelKey: asString((item as Record<string, unknown>)?.labelKey),
      blurbKey: asString((item as Record<string, unknown>)?.blurbKey),
    })),
    experienceTitle: asString(pick(block, "experienceTitle")),
    experience: (Array.isArray(pick(block, "experience"))
      ? (pick(block, "experience") as unknown[])
      : []
    ).map((item, index) => ({
      id: String(index),
      textKey: asString((item as Record<string, unknown>)?.textKey),
    })),
    galleryTitle: asString(pick(block, "galleryTitle")),
  };
}

/** Default (empty) content — used when no published block exists. */
export const EMPTY_HERO: HeroContent = {
  eyebrow: "",
  headlineLines: ["", "", ""],
  statement: "",
  subtitle: "",
  scrollLabel: "",
};

export const EMPTY_INTRO: IntroContent = {
  label: "",
  headlineLines: ["", ""],
  lead: "",
  body: "",
  indexLabel: "",
};

export const EMPTY_SECTOR_SCENE: SectorSceneContent = {
  headlineLines: ["", ""],
  lead: "",
  body: "",
};
