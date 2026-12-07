import type { DemoEntry, DemoGalleryItem } from "./types";

/**
 * Food Supply Chain — illustrative demo content.
 *
 * Categories are sample groupings for this concept preview, not a catalogue
 * of current Alder operations. `labelKey` / `blurbKey` are exact key
 * suffixes inside `Home.sectors.food.categories` in `messages/*.json`.
 */
export const foodCategories: readonly DemoEntry[] = [
  { id: "fresh-produce", labelKey: "freshProduceLabel", blurbKey: "freshProduceBlurb" },
  { id: "chilled-frozen", labelKey: "chilledFrozenLabel", blurbKey: "chilledFrozenBlurb" },
  { id: "dry-goods", labelKey: "dryGoodsLabel", blurbKey: "dryGoodsBlurb" },
  { id: "distribution", labelKey: "distributionLabel", blurbKey: "distributionBlurb" },
];

/** Stills extracted from the licensed food footage. */
export const foodGallery: readonly DemoGalleryItem[] = [
  { src: "/media/gallery/food-1.jpg", altKey: "galleryFood1Alt" },
  { src: "/media/gallery/food-2.jpg", altKey: "galleryFood2Alt" },
  { src: "/media/gallery/food-3.jpg", altKey: "galleryFood3Alt" },
];
