/**
 * Shared types for the illustrative demo-content layer.
 *
 * Demo files hold *structure only* — ids, message keys and media paths.
 * Every string a visitor reads lives in `messages/en.json` / `messages/ar.json`,
 * so Arabic renders from the same components with no duplicated markup.
 *
 * Nothing in this layer may record a company fact (no locations, counts,
 * prices, dates or operational claims). Each block is surfaced behind the
 * "Concept Preview" label so it can never read as verified Alder operations.
 */

/** One labelled demo category / service row. */
export interface DemoEntry {
  /** Stable key, also used to pair EN/AR message keys. */
  id: string;
  /** Key inside the owning sector's message namespace. */
  labelKey: string;
  /** Key for the one-line description, same namespace. */
  blurbKey: string;
}

/** A sample room category in the hospitality preview. */
export interface DemoRoom {
  id: string;
  nameKey: string;
  descKey: string;
  /** Still from the licensed hospitality footage (see ASSET-LICENSES.md). */
  image: string;
  imageAltKey: string;
  /** Amenity ids from `hospitalityAmenities`. */
  amenityIds: readonly string[];
}

/** Amenity chip in the hospitality preview. */
export interface DemoAmenity {
  id: string;
  labelKey: string;
}

/** One still in a scene gallery. */
export interface DemoGalleryItem {
  src: string;
  altKey: string;
}

/** A filmed slide. `src` is the last frame of the clip. */
export interface DemoGalleryClip extends DemoGalleryItem {
  clip: string;
  phoneClip: string;
  /** One word for the stage it shows. */
  titleKey: string;
}

/** An illustrative station-experience note (fuel scene). */
export interface DemoNote {
  id: string;
  textKey: string;
}
