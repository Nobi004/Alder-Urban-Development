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

/** The pages in the navigation. */
export type SectionId = SectorId | "about" | "news" | "careers" | "contact";

/** The page of a sector. Its homepage section keeps the id as an anchor. */
export const sectorPath = (id: SectorId) => `/sectors/${id}` as const;

export interface NavItem {
  /** The page this item stands for. */
  section: SectionId;
  href: string;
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

/** Primary navigation. */
export const primaryNav: readonly NavItem[] = [
  { section: "about", href: "/about", labelKey: "about" },
  { section: "food-supply-chain", href: sectorPath("food-supply-chain"), labelKey: "foodSupplyChain" },
  { section: "hospitality", href: sectorPath("hospitality"), labelKey: "hospitality" },
  { section: "fuel-stations", href: sectorPath("fuel-stations"), labelKey: "fuelStations" },
  { section: "news", href: "/news", labelKey: "news" },
  { section: "careers", href: "/careers", labelKey: "careers" },
  { section: "contact", href: "/contact", labelKey: "contact" },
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

/** Legal texts, for the footer. */
export const legalNav = [
  { href: "/privacy", labelKey: "privacy" },
  { href: "/terms", labelKey: "terms" },
] as const;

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

/** The opening shot of a page, wide and tall. */
export interface SectorOpening {
  wide: { poster: string; clip: string };
  phone: { poster: string; clip: string };
  /** The others play once and hold their last frame. */
  loop: boolean;
}

const opening = (name: string, loop: boolean): SectorOpening => ({
  wide: { poster: `/media/footage/${name}.jpg`, clip: `/media/footage/${name}.mp4` },
  phone: { poster: `/media/footage/${name}-phone.jpg`, clip: `/media/footage/${name}-phone.mp4` },
  loop,
});

export const sectorOpenings: Record<SectorId, SectorOpening> = {
  "food-supply-chain": opening("film-harvest", true),
  hospitality: opening("film-hotel", true),
  "fuel-stations": opening("station-wide", false),
};

/** The opening shots of the company pages. */
export const pageOpenings = {
  about: opening("film-road", true),
  news: opening("film-loading", true),
  careers: opening("film-storage", true),
  contact: {
    ...opening("hotel-arrive", false),
    // The tall clip has no still of its own.
    phone: {
      poster: "/media/footage/hotel-arrive.jpg",
      clip: "/media/footage/hotel-arrive-phone.mp4",
    },
  },
} satisfies Record<string, SectorOpening>;
