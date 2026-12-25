import { getTranslations } from "next-intl/server";

import type { SectorSceneContent } from "@/lib/api/content";
import {
  foodCategories,
  foodGallery,
  hospitalityAmenities,
  hospitalityRooms,
  fuelServices,
  fuelExperience,
} from "@/lib/demo";
import { sceneMedia } from "@/lib/config/site";
import { SectorScene } from "./SectorScene";
import { DemoLabel } from "@/components/ui/DemoLabel";
import { Gallery } from "@/components/ui/Gallery";
import { LineReveal } from "@/components/motion/LineReveal";

/**
 * Server half of the three sector scenes.
 *
 * Receives typed sector scene content (from the API repository) keyed by
 * sector ("food", "hospitality", "fuel"). Falls back to translation
 * messages and demo data when no published block exists.
 *
 * Every string is resolved here so `SectorScene` stays a pure view +
 * motion component. The demo chip renders wherever sample content appears.
 */
export async function HomeScenes({
  scenes,
}: {
  scenes: Record<string, SectorSceneContent | null>;
}) {
  const [t, demo] = await Promise.all([
    getTranslations("Home"),
    getTranslations("Demo"),
  ]);

  const rawSectorContent: Record<string, Record<string, unknown>> = {
    food: t.raw("sectors.food") as Record<string, unknown>,
    hospitality: t.raw("sectors.hospitality") as Record<string, unknown>,
    fuel: t.raw("sectors.fuel") as Record<string, unknown>,
  };

  /** Resolve a dotted key path (`rooms.deluxeKingName`) inside a raw block. */
  const pick = (
    block: Record<string, unknown>,
    path: string,
    fallback: string = "",
  ): string => {
    const value = path
      .split(".")
      .reduce<unknown>(
        (node, key) => (node as Record<string, unknown>)?.[key],
        block,
      );
    return typeof value === "string" ? value : fallback;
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

  /**
   * Structure-only demo lists for the fallback path — ids and message-key
   * suffixes only, so every string still resolves from `messages/*.json`
   * (EN and AR alike). Shapes match `SectorSceneContent` exactly.
   */
  const demoLists: Partial<
    Record<
      string,
      Pick<
        SectorSceneContent,
        "categories" | "amenities" | "rooms" | "services" | "experience"
      >
    >
  > = {
    food: { categories: [...foodCategories] },
    hospitality: {
      amenities: [...hospitalityAmenities],
      rooms: [...hospitalityRooms],
    },
    fuel: { services: [...fuelServices], experience: [...fuelExperience] },
  };

  const resolveScene = (
    sector: string,
    content: SectorSceneContent | null,
  ): SectorSceneContent => {
    if (content) return content;
    // Fallback to translations + the demo sample lists
    const block = rawSectorContent[sector] ?? {};
    return {
      headlineLines: [
        pick(block, "headlineLine1"),
        pick(block, "headlineLine2"),
      ],
      lead: pick(block, "lead"),
      body: pick(block, "body"),
      categoriesTitle: pick(block, "categoriesTitle"),
      amenitiesTitle: pick(block, "amenitiesTitle"),
      roomsTitle: pick(block, "roomsTitle"),
      servicesTitle: pick(block, "servicesTitle"),
      experienceTitle: pick(block, "experienceTitle"),
      galleryTitle: pick(block, "galleryTitle"),
      ...demoLists[sector],
    };
  };

  const foodScene = resolveScene("food", scenes["food"]);
  const hospScene = resolveScene("hospitality", scenes["hospitality"]);
  const fuelScene = resolveScene("fuel", scenes["fuel"]);

  /**
   * Filmstrip stills for the food scene — demo content only on the
   * fallback path (a published block never carries gallery data), with
   * alt text resolved from the same message namespace as the lists.
   */
  const foodGalleryItems = scenes["food"]
    ? []
    : foodGallery.map((item) => ({
        src: item.src,
        alt: pick(rawSectorContent.food, item.altKey),
      }));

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
                lines={foodScene.headlineLines}
                className="mt-6 font-display text-[clamp(2rem,4.4vw,3.6rem)] leading-[1.06] font-light tracking-display text-paper rtl:leading-[1.32]"
              />

              <p className="mt-6 max-w-xl text-[1.05rem] leading-relaxed text-paper/80 md:text-lg">
                {foodScene.lead}
              </p>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-paper/55">
                {foodScene.body}
              </p>

              {foodScene.categoriesTitle ? (
                <>
                  <p className="mt-10 tracking-label text-[0.62rem] font-medium text-gold-400">
                    {foodScene.categoriesTitle}
                  </p>
                  <ul className="mt-5 divide-y divide-white/10 border-y border-white/10">
                    {foodScene.categories?.map((entry) => (
                      <li key={entry.id} className="py-4">
                        <p className="font-display text-lg text-paper">
                          {pick(
                            rawSectorContent.food,
                            `categories.${entry.labelKey}`,
                          )}
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-paper/55">
                          {pick(
                            rawSectorContent.food,
                            `categories.${entry.blurbKey}`,
                          )}
                        </p>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}

              <div className="lg:col-span-5 lg:col-start-8">
                <Gallery
                  items={foodGalleryItems}
                  label={foodScene.galleryTitle || ""}
                  previousLabel={demo("galleryPrevious")}
                  nextLabel={demo("galleryNext")}
                  statusTemplate={demo.raw("galleryStatus")}
                  header={
                    <p className="tracking-label text-[0.62rem] font-medium text-gold-400">
                      {foodScene.galleryTitle || ""}
                    </p>
                  }
                />
              </div>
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
                lines={hospScene.headlineLines}
                className="mt-6 font-display text-[clamp(2rem,4.4vw,3.6rem)] leading-[1.06] font-light tracking-display text-paper rtl:leading-[1.32]"
              />

              <p className="mt-6 max-w-xl text-[1.05rem] leading-relaxed text-paper/80 md:text-lg">
                {hospScene.lead}
              </p>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-paper/55">
                {hospScene.body}
              </p>

              {hospScene.amenitiesTitle ? (
                <>
                  <p className="mt-10 tracking-label text-[0.62rem] font-medium text-gold-400">
                    {hospScene.amenitiesTitle}
                  </p>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {hospScene.amenities?.map((amenity) => (
                      <li
                        key={amenity.id}
                        className="border border-white/15 px-3 py-1.5 text-[0.68rem] tracking-[0.14em] text-paper/75 uppercase rtl:tracking-normal"
                      >
                        {pick(rawSectorContent.hospitality, `amenities.${amenity.labelKey}`)}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}

              <div className="lg:col-span-5 lg:col-start-8">
                {hospScene.roomsTitle ? (
                  <>
                    <p className="tracking-label text-[0.62rem] font-medium text-gold-400">
                      {hospScene.roomsTitle}
                    </p>
                    <ul className="mt-5 divide-y divide-white/10 border-y border-white/10">
                      {hospScene.rooms?.map((room) => (
                        <li key={room.id} className="py-4">
                          <p className="font-display text-lg text-paper">
                            {pick(rawSectorContent.hospitality, `rooms.${room.nameKey}`)}
                          </p>
                          <p className="mt-1 text-sm leading-relaxed text-paper/55">
                            {pick(rawSectorContent.hospitality, `rooms.${room.descKey}`)}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : null}
              </div>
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
                lines={fuelScene.headlineLines}
                className="mt-6 font-display text-[clamp(2rem,4.4vw,3.6rem)] leading-[1.06] font-light tracking-display text-paper rtl:leading-[1.32]"
              />

              <p className="mt-6 max-w-xl text-[1.05rem] leading-relaxed text-paper/80 md:text-lg">
                {fuelScene.lead}
              </p>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-paper/55">
                {fuelScene.body}
              </p>

              {fuelScene.servicesTitle ? (
                <>
                  <p className="mt-10 tracking-label text-[0.62rem] font-medium text-gold-400">
                    {fuelScene.servicesTitle}
                  </p>
                  <ul className="mt-5 divide-y divide-white/10 border-y border-white/10">
                    {fuelScene.services?.map((entry) => (
                      <li key={entry.id} className="py-4">
                        <p className="font-display text-lg text-paper">
                          {pick(rawSectorContent.fuel, `services.${entry.labelKey}`)}
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-paper/55">
                          {pick(rawSectorContent.fuel, `services.${entry.blurbKey}`)}
                        </p>
                      </li>
                    ))}
                  </ul>

                  <p className="mt-10 tracking-label text-[0.62rem] font-medium text-gold-400">
                    {fuelScene.experienceTitle}
                  </p>
                  <ul className="mt-4 space-y-2.5">
                    {fuelScene.experience?.map((note) => (
                      <li
                        key={note.id}
                        className="flex gap-3 text-sm leading-relaxed text-paper/70"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-2 size-1 shrink-0 rounded-full bg-gold-400"
                        />
                        {pick(rawSectorContent.fuel, note.textKey)}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </div>
          </div>
        }
      />
    </>
  );
}
