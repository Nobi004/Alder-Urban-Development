import type { DemoEntry, DemoNote } from "./types";

/**
 * Fuel Stations — illustrative demo content.
 *
 * No station locations, station counts, fuel prices or operational claims
 * are recorded anywhere in this file. Service rows and experience notes are
 * samples for this concept preview. Keys are exact suffixes inside
 * `Home.sectors.fuel` in `messages/*.json`.
 */
export const fuelServices: readonly DemoEntry[] = [
  { id: "fuel-services", labelKey: "fuelServicesLabel", blurbKey: "fuelServicesBlurb" },
  { id: "convenience-retail", labelKey: "convenienceRetailLabel", blurbKey: "convenienceRetailBlurb" },
  { id: "vehicle-services", labelKey: "vehicleServicesLabel", blurbKey: "vehicleServicesBlurb" },
];

/** Illustrative station-experience notes (fuel scene preview panel). */
export const fuelExperience: readonly DemoNote[] = [
  { id: "forecourt", textKey: "experienceForecourt" },
  { id: "lighting", textKey: "experienceLighting" },
  { id: "wayfinding", textKey: "experienceWayfinding" },
];
