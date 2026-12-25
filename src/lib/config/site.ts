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

/** The three business areas. */
export type SectorId = "food-supply-chain" | "hospitality" | "fuel-stations";

/** Homepage sections the navigation can point at. */
export type SectionId = SectorId | "intro" | "news" | "careers" | "contact";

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
    | "careers"
    | "contact";
}

/** Primary navigation — anchors into the homepage for the foundation build. */
export const primaryNav: readonly NavItem[] = [
  { section: "intro", hash: "intro", labelKey: "about" },
  { section: "food-supply-chain", hash: "food-supply-chain", labelKey: "foodSupplyChain" },
  { section: "hospitality", hash: "hospitality", labelKey: "hospitality" },
  { section: "fuel-stations", hash: "fuel-stations", labelKey: "fuelStations" },
  { section: "news", hash: "news", labelKey: "news" },
  { section: "careers", hash: "careers", labelKey: "careers" },
  { section: "contact", hash: "contact", labelKey: "contact" },
];

/**
 * The three business areas, in brief order.
 *
 * Derived from `primaryNav` so the corporate introduction index can never
 * drift out of sync with the navigation.
 */
export const sectorNav = primaryNav.filter(
  (item): item is NavItem & { section: SectorId } =>
    ["food-supply-chain", "hospitality", "fuel-stations"].includes(item.section),
);

/** Everything else, for the footer. */
export const companyNav = primaryNav.filter(
  (item) => !sectorNav.some(({ section }) => section === item.section),
);

/** One loop of the hero's footage, with its still. */
export interface HeroFootage {
  /** 1080p H.264. */
  src: string;
  /** VP9 twin, smaller. */
  srcWebm?: string;
  poster: string;
}

/**
 * The hero: a truck driving into the sunset, filmed (`scripts/build-footage.mjs`).
 * The road stays clear of the headline, so each reading direction has its own
 * framing, and phones a tall one.
 */
export const heroMedia: Record<"ltr" | "rtl" | "phone", HeroFootage> = {
  ltr: {
    src: "/media/footage/hero-ltr.mp4",
    srcWebm: "/media/footage/hero-ltr.webm",
    poster: "/media/footage/hero-ltr.jpg",
  },
  rtl: {
    src: "/media/footage/hero-rtl.mp4",
    srcWebm: "/media/footage/hero-rtl.webm",
    poster: "/media/footage/hero-rtl.jpg",
  },
  phone: {
    src: "/media/footage/hero-phone.mp4",
    poster: "/media/footage/hero-phone.jpg",
  },
};

/** One short shot per sector, and the still of its last frame. */
export const sectorShots: Record<SectorId, { picture: string; clip: string }> = {
  "food-supply-chain": {
    picture: "/media/footage/card-food.jpg",
    clip: "/media/footage/card-food.mp4",
  },
  hospitality: {
    picture: "/media/footage/card-hotel.jpg",
    clip: "/media/footage/card-hotel.mp4",
  },
  "fuel-stations": {
    picture: "/media/footage/card-fuel.jpg",
    clip: "/media/footage/card-fuel.mp4",
  },
};
