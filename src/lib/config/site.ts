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
  /** Descriptors of the three business sectors (from the brief). */
  sectors: ["Food Supply Chain", "Hospitality", "Fuel Stations"],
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
 * `null` (the current state — no approved assets have been supplied) makes
 * `HeroMedia` render the designed fallback: an abstract architectural
 * atmosphere, deliberately non-photographic so it can never be mistaken for
 * Alder-owned imagery.
 *
 * When approved assets land in `public/media/`, set this once:
 *
 *   { kind: "image", src: "/media/hero.jpg", alt: "…", width: 2400, height: 1600 }
 *   { kind: "video", src: "/media/hero-loop.mp4", poster: "/media/hero-poster.jpg" }
 *
 * No component changes are required — that is the point of the slot.
 */
export type HeroMediaSlot =
  | { kind: "image"; src: string; alt: string; width: number; height: number }
  | { kind: "video"; src: string; poster: string };

export const heroMedia: HeroMediaSlot | null = null;

/**
 * Ordered homepage architecture. `hero` is rendered by its own component;
 * everything else renders through `SectionShell`.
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
