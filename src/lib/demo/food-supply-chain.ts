import type { DemoEntry, DemoGalleryClip } from "./types";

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

const shot = (name: string, key: string): DemoGalleryClip => ({
  src: `/media/footage/strip-${name}.jpg`,
  clip: `/media/footage/strip-${name}.mp4`,
  phoneClip: `/media/footage/strip-${name}-phone.mp4`,
  altKey: `${key}Alt`,
  titleKey: `${key}Title`,
});

/** Filmed clips (see ASSET-LICENSES.md), in the order the food travels. */
export const foodGallery: readonly DemoGalleryClip[] = [
  shot("orchard", "galleryFood1"),
  shot("sorting", "galleryFood2"),
  shot("loading", "galleryFood3"),
];

/** One picture for each category row, used in order. */
export const foodCategoryPictures: readonly string[] = [
  "/media/footage/still-harvest.jpg",
  "/media/footage/still-loading.jpg",
  "/media/footage/still-storage.jpg",
  "/media/footage/still-truck.jpg",
];
