import { getTranslations } from "next-intl/server";
import { sceneMedia } from "@/lib/config/site";
import {
  foodCategories,
  foodGallery,
  hospitalityRooms,
  hospitalityAmenities,
  hospitalityGallery,
  fuelServices,
  fuelExperience,
} from "@/lib/demo";
import { SectorScene } from "./SectorScene";
import { DemoLabel } from "@/components/ui/DemoLabel";
import { Gallery } from "@/components/ui/Gallery";
import { LineReveal } from "@/components/motion/LineReveal";

/**
 * Server half of the three sector scenes.
 *
 * Every string is resolved from `messages/*.json` here so `SectorScene`
 * stays a pure view + motion component, and every structure comes from the
 * typed demo layer (`src/lib/demo/*`) — nothing is hardcoded in this file.
 * The demo chip renders wherever sample content appears.
 */
export async function HomeScenes() {
  const [t, demo] = await Promise.all([
    getTranslations("Home"),
    getTranslations("Demo"),
  ]);

  const food = t.raw("sectors.food") as Record<string, unknown>;
  const hosp = t.raw("sectors.hospitality") as Record<string, unknown>;
  const fuel = t.raw("sectors.fuel") as Record<string, unknown>;

  /** Resolve a dotted key path (`rooms.deluxeKingName`) inside a raw block. */
  const pick = (block: Record<string, unknown>, path: string): string => {
    const value = path
      .split(".")
      .reduce<unknown>(
        (node, key) => (node as Record<string, unknown>)?.[key],
        block,
      );
    return typeof value === "string" ? value : "";
  };

  const chip = <DemoLabel text={demo("label")} />;

  const sceneIndex = (n: number) => (
    <div className="flex items-center gap-6">
      <span className="font-display text-sm font-medium tracking-[0.3em] text-gold-400">
        {String(n).padStart(2, "0")}
      </span>
      <span aria-hidden="true" className="h-px flex-1 bg-white/15" />
    </div>
  );

  return (
    <>
      {/* 02 — Food Supply Chain */}
      <SectorScene
        id="food-supply-chain"
        labelledBy="food-supply-chain-title"
        media={sceneMedia.food}
        panel={
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-6">
              {sceneIndex(2)}
              <div className="mt-8">{chip}</div>

              <LineReveal
                as="h2"
                id="food-supply-chain-title"
                lines={[
                  pick(food, "headlineLine1"),
                  pick(food, "headlineLine2"),
                ]}
                className="mt-6 font-display text-[clamp(2rem,4.4vw,3.6rem)] leading-[1.06] font-light tracking-display text-paper rtl:leading-[1.32]"
              />

              <p className="mt-6 max-w-xl text-[1.05rem] leading-relaxed text-paper/80 md:text-lg">
                {pick(food, "lead")}
              </p>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-paper/55">
                {pick(food, "body")}
              </p>
            </div>

            <div className="lg:col-span-5 lg:col-start-8">
              <p className="tracking-label text-[0.62rem] font-medium text-gold-400">
                {pick(food, "categoriesTitle")}
              </p>
              <ul className="mt-5 divide-y divide-white/10 border-y border-white/10">
                {foodCategories.map((entry) => (
                  <li key={entry.id} className="py-4">
                    <p className="font-display text-lg text-paper">
                      {pick(food, `categories.${entry.labelKey}`)}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-paper/55">
                      {pick(food, `categories.${entry.blurbKey}`)}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-7">
              <Gallery
                items={foodGallery.map((item) => ({
                  src: item.src,
                  alt: pick(food, item.altKey),
                }))}
                label={pick(food, "galleryTitle")}
                previousLabel={demo("galleryPrevious")}
                nextLabel={demo("galleryNext")}
                statusTemplate={demo.raw("galleryStatus")}
                header={
                  <p className="tracking-label text-[0.62rem] font-medium text-gold-400">
                    {pick(food, "galleryTitle")}
                  </p>
                }
              />
            </div>
          </div>
        }
      />

      {/* 03 — Hospitality */}
      <SectorScene
        id="hospitality"
        labelledBy="hospitality-title"
        media={sceneMedia.hospitality}
        panel={
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-6">
              {sceneIndex(3)}
              <div className="mt-8">{chip}</div>

              <LineReveal
                as="h2"
                id="hospitality-title"
                lines={[pick(hosp, "headlineLine1"), pick(hosp, "headlineLine2")]}
                className="mt-6 font-display text-[clamp(2rem,4.4vw,3.6rem)] leading-[1.06] font-light tracking-display text-paper rtl:leading-[1.32]"
              />

              <p className="mt-6 max-w-xl text-[1.05rem] leading-relaxed text-paper/80 md:text-lg">
                {pick(hosp, "lead")}
              </p>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-paper/55">
                {pick(hosp, "body")}
              </p>

              <p className="mt-10 tracking-label text-[0.62rem] font-medium text-gold-400">
                {pick(hosp, "amenitiesTitle")}
              </p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {hospitalityAmenities.map((amenity) => (
                  <li
                    key={amenity.id}
                    className="border border-white/15 px-3 py-1.5 text-[0.68rem] tracking-[0.14em] text-paper/75 uppercase rtl:tracking-normal"
                  >
                    {pick(hosp, `amenities.${amenity.labelKey}`)}
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-5 lg:col-start-8">
              <p className="tracking-label text-[0.62rem] font-medium text-gold-400">
                {pick(hosp, "roomsTitle")}
              </p>
              <ul className="mt-5 divide-y divide-white/10 border-y border-white/10">
                {hospitalityRooms.map((room) => (
                  <li key={room.id} className="py-4">
                    <p className="font-display text-lg text-paper">
                      {pick(hosp, `rooms.${room.nameKey}`)}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-paper/55">
                      {pick(hosp, `rooms.${room.descKey}`)}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-7">
              <Gallery
                items={hospitalityGallery.map((item) => ({
                  src: item.src,
                  alt: pick(hosp, item.altKey),
                }))}
                label={pick(hosp, "galleryTitle")}
                previousLabel={demo("galleryPrevious")}
                nextLabel={demo("galleryNext")}
                statusTemplate={demo.raw("galleryStatus")}
                header={
                  <p className="tracking-label text-[0.62rem] font-medium text-gold-400">
                    {pick(hosp, "galleryTitle")}
                  </p>
                }
              />
            </div>
          </div>
        }
      />

      {/* 04 — Fuel Stations */}
      <SectorScene
        id="fuel-stations"
        labelledBy="fuel-stations-title"
        media={sceneMedia.fuel}
        panel={
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-6">
              {sceneIndex(4)}
              <div className="mt-8">{chip}</div>

              <LineReveal
                as="h2"
                id="fuel-stations-title"
                lines={[pick(fuel, "headlineLine1"), pick(fuel, "headlineLine2")]}
                className="mt-6 font-display text-[clamp(2rem,4.4vw,3.6rem)] leading-[1.06] font-light tracking-display text-paper rtl:leading-[1.32]"
              />

              <p className="mt-6 max-w-xl text-[1.05rem] leading-relaxed text-paper/80 md:text-lg">
                {pick(fuel, "lead")}
              </p>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-paper/55">
                {pick(fuel, "body")}
              </p>
            </div>

            <div className="lg:col-span-5 lg:col-start-8">
              <p className="tracking-label text-[0.62rem] font-medium text-gold-400">
                {pick(fuel, "servicesTitle")}
              </p>
              <ul className="mt-5 divide-y divide-white/10 border-y border-white/10">
                {fuelServices.map((entry) => (
                  <li key={entry.id} className="py-4">
                    <p className="font-display text-lg text-paper">
                      {pick(fuel, `services.${entry.labelKey}`)}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-paper/55">
                      {pick(fuel, `services.${entry.blurbKey}`)}
                    </p>
                  </li>
                ))}
              </ul>

              <p className="mt-10 tracking-label text-[0.62rem] font-medium text-gold-400">
                {pick(fuel, "experienceTitle")}
              </p>
              <ul className="mt-4 space-y-2.5">
                {fuelExperience.map((note) => (
                  <li
                    key={note.id}
                    className="flex gap-3 text-sm leading-relaxed text-paper/70"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-2 size-1 shrink-0 rounded-full bg-gold-400"
                    />
                    {pick(fuel, note.textKey)}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        }
      />
    </>
  );
}
