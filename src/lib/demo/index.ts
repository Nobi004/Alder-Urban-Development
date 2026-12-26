/**
 * Demo-content barrel.
 *
 * Structure-only data for the three sector scenes. All visitor-facing copy
 * lives in `messages/*.json`; media files and their provenance live in
 * `public/media/` (see `ASSET-LICENSES.md`).
 */
export { foodCategories, foodCategoryPictures, foodGallery } from "./food-supply-chain";
export {
  hospitalityRooms,
  hospitalityAmenities,
  hospitalityGallery,
} from "./hospitality";
export { fuelServices, fuelExperience } from "./fuel-stations";
export type {
  DemoEntry,
  DemoRoom,
  DemoAmenity,
  DemoGalleryItem,
  DemoNote,
} from "./types";
