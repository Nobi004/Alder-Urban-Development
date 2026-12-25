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

/** Frames from the filmed clips (see ASSET-LICENSES.md). */
export const foodGallery: readonly DemoGalleryItem[] = [
  { src: "/media/footage/still-grove.jpg", altKey: "galleryFood1Alt" },
  { src: "/media/footage/still-sorting.jpg", altKey: "galleryFood2Alt" },
  { src: "/media/footage/still-loading.jpg", altKey: "galleryFood3Alt" },
];
