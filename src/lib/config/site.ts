/**
 * Typed site-wide configuration.
 *
 * Everything a future CMS or brand-guidelines drop-in needs to change lives
 * here (plus `messages/*.json` and `src/styles/tokens.css`). No company facts
 * beyond what the brief states are recorded in this file.
 */

export const siteConfig = {
  /** Authoritative brand name from the brief. */
  name: "Alder Urban Development",
  /** Short form used by the placeholder wordmark until the real logo arrives. */
  shortName: "Alder",
  /**
   * Endonyms — each language names itself, so these are not translated.
   * Drives the language switcher and the `hreflang` labels.
   */
  localeNames: {
    en: "English",
    ar: "العربية",
  } as Record<string, string>,
  /**
   * Canonical origin for SEO metadata. Overridden per environment via
   * NEXT_PUBLIC_SITE_URL — never hardcode a production domain here.
   */
  defaultOrigin: "http://localhost:3000",
} as const;

/** Every section slot that exists on the homepage. */
export type SectionId =
  | "hero"
  | "intro"
  | "food-supply-chain"
  | "hospitality"
  | "fuel-stations"
  | "highlights"
  | "news"
  | "contact";

export interface NavItem {
  /** Section this item points at. */
  section: SectionId;
  /** In-page anchor (without the leading `#`). */
  hash: string;
  /** Key inside the `Nav` message namespace. */
  labelKey:
    | "about"
    | "foodSupplyChain"
    | "hospitality"
    | "fuelStations"
    | "news"
    | "contact";
}

/** Primary navigation — anchors into the homepage for the foundation build. */
export const primaryNav: readonly NavItem[] = [
  { section: "intro", hash: "intro", labelKey: "about" },
  { section: "food-supply-chain", hash: "food-supply-chain", labelKey: "foodSupplyChain" },
  { section: "hospitality", hash: "hospitality", labelKey: "hospitality" },
  { section: "fuel-stations", hash: "fuel-stations", labelKey: "fuelStations" },
  { section: "news", hash: "news", labelKey: "news" },
  { section: "contact", hash: "contact", labelKey: "contact" },
];

/**
 * The three business areas, in brief order.
 *
 * Derived from `primaryNav` so the corporate introduction index can never
 * drift out of sync with the navigation.
 */
export const sectorNav: readonly NavItem[] = primaryNav.filter((item) =>
  ["food-supply-chain", "hospitality", "fuel-stations"].includes(item.section),
);

/**
 * Replaceable hero media slot.
 *
 * `null` makes `HeroMedia` render the designed fallback: an abstract
 * architectural atmosphere, deliberately non-photographic so it can never be
 * mistaken for Alder-owned imagery.
 *
 * Video variants (`srcWebm`, `srcMobile`) are optional — the player picks
 * the best supported source at runtime, exactly like `SceneMedia`.
 * Provenance for every file referenced here lives in
 * `public/media/ASSET-LICENSES.md`.
 */
export type HeroMediaSlot =
  | { kind: "image"; src: string; alt: string; width: number; height: number }
  | {
      kind: "video";
      src: string;
      poster: string;
      srcWebm?: string;
      srcMobile?: string;
    };

export const heroMedia: HeroMediaSlot = {
  kind: "video",
  src: "/media/hero.mp4",
  srcWebm: "/media/hero.webm",
  srcMobile: "/media/hero-720.mp4",
  poster: "/media/hero-poster.jpg",
};

/** One sector scene's sticky media layer (see `SceneMedia`). */
export interface SceneMediaSlot {
  /** 1080p H.264 master. */
  src: string;
  /** VP9 twin, when the encode exists. */
  srcWebm?: string;
  /** 720p H.264 for small screens. */
  srcMobile?: string;
  poster: string;
  /** Scene grade — an rgba() wash layered over the footage. */
  tint?: string;
}

/**
 * Licensed footage behind the three sector scenes. Local files only (no
 * hotlinks); every source is recorded in `public/media/ASSET-LICENSES.md`.
 */
export const sceneMedia: Record<
  "food" | "hospitality" | "fuel",
  SceneMediaSlot
> = {
  food: {
    src: "/media/scene-food.mp4",
    srcWebm: "/media/scene-food.webm",
    srcMobile: "/media/scene-food-720.mp4",
    poster: "/media/scene-food-poster.jpg",
    tint: "rgba(18, 13, 7, 0.40)",
  },
  hospitality: {
    src: "/media/scene-hospitality.mp4",
    srcWebm: "/media/scene-hospitality.webm",
    srcMobile: "/media/scene-hospitality-720.mp4",
    poster: "/media/scene-hospitality-poster.jpg",
    tint: "rgba(16, 12, 7, 0.38)",
  },
  fuel: {
    src: "/media/scene-fuel.mp4",
    srcWebm: "/media/scene-fuel.webm",
    srcMobile: "/media/scene-fuel-720.mp4",
    poster: "/media/scene-fuel-poster.jpg",
    tint: "rgba(10, 11, 14, 0.42)",
  },
};

/**
 * Ordered homepage architecture. Each id maps to the component that renders
 * it in `src/app/[locale]/page.tsx` (hero, intro, the three sector scenes,
 * two editorial bands, the closing).
 */
export interface HomeSection {
  id: SectionId;
  /** Key inside the `Home.sections` message namespace. */
  titleKey:
    | "intro"
    | "foodSupplyChain"
    | "hospitality"
    | "fuelStations"
    | "highlights"
    | "news"
    | "contact";
}

export const homeSections: readonly HomeSection[] = [
  { id: "intro", titleKey: "intro" },
  { id: "food-supply-chain", titleKey: "foodSupplyChain" },
  { id: "hospitality", titleKey: "hospitality" },
  { id: "fuel-stations", titleKey: "fuelStations" },
  { id: "highlights", titleKey: "highlights" },
  { id: "news", titleKey: "news" },
  { id: "contact", titleKey: "contact" },
];
