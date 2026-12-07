import type { DemoAmenity, DemoGalleryItem, DemoRoom } from "./types";

/**
 * Hospitality — illustrative demo content.
 *
 * Room categories, descriptions and amenities are samples for this concept
 * preview; they do not represent actual Alder hotel rooms, inventory or
 * availability. Keys are exact suffixes inside `Home.sectors.hospitality`
 * in `messages/*.json`.
 */
export const hospitalityRooms: readonly DemoRoom[] = [
  {
    id: "deluxe-king",
    nameKey: "deluxeKingName",
    descKey: "deluxeKingDesc",
    image: "/media/gallery/room-1.jpg",
    imageAltKey: "roomDeluxeKingAlt",
    amenityIds: ["wifi", "breakfast", "concierge"],
  },
  {
    id: "double-deluxe",
    nameKey: "doubleDeluxeName",
    descKey: "doubleDeluxeDesc",
    image: "/media/gallery/room-2.jpg",
    imageAltKey: "roomDoubleDeluxeAlt",
    amenityIds: ["wifi", "parking", "fitness"],
  },
  {
    id: "executive-suite",
    nameKey: "executiveSuiteName",
    descKey: "executiveSuiteDesc",
    image: "/media/gallery/room-3.jpg",
    imageAltKey: "roomExecutiveSuiteAlt",
    amenityIds: ["wifi", "breakfast", "roomService", "concierge"],
  },
];

export const hospitalityAmenities: readonly DemoAmenity[] = [
  { id: "wifi", labelKey: "wifi" },
  { id: "breakfast", labelKey: "breakfast" },
  { id: "parking", labelKey: "parking" },
  { id: "fitness", labelKey: "fitness" },
  { id: "concierge", labelKey: "concierge" },
  { id: "roomService", labelKey: "roomService" },
];

/** Filmstrip stills extracted from the licensed hospitality footage. */
export const hospitalityGallery: readonly DemoGalleryItem[] = [
  { src: "/media/gallery/hospitality-1.jpg", altKey: "galleryHosp1Alt" },
  { src: "/media/gallery/hospitality-2.jpg", altKey: "galleryHosp2Alt" },
  { src: "/media/gallery/hospitality-3.jpg", altKey: "galleryHosp3Alt" },
  { src: "/media/gallery/hospitality-4.jpg", altKey: "galleryHosp4Alt" },
];
