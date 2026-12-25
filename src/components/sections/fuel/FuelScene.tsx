import { sceneMedia } from "@/lib/config/site";
import { DemoLabel } from "@/components/ui/DemoLabel";
import { LineReveal } from "@/components/motion/LineReveal";
import { SectorScene } from "../SectorScene";
import { SectorList } from "../SectorList";
import { SceneIndex, pick, type SectorSceneProps } from "../sectorContent";

/** 04: Fuel Stations. */
export function FuelScene({ content, copy, demoLabel }: SectorSceneProps) {
  return (
    <SectorScene
      id="fuel-stations"
      labelledBy="fuel-stations-title"
      media={sceneMedia.fuel}
      panel={
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-6">
            <SceneIndex number={4} />
            <div className="mt-8"><DemoLabel text={demoLabel} /></div>

            <LineReveal
              as="h2"
              id="fuel-stations-title"
              lines={content.headlineLines}
              className="mt-6 font-display text-[clamp(min(2rem,13vw),4.4vw,3.6rem)] leading-[1.06] font-light tracking-display text-paper rtl:leading-[1.32]"
            />

            <p className="mt-6 max-w-xl text-[1.05rem] leading-relaxed text-paper/80 md:text-lg">
              {content.lead}
            </p>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-paper/55">
              {content.body}
            </p>
          </div>

          <div className="self-end lg:col-span-4 lg:col-start-9">
            {content.experienceTitle ? (
              <>
                <p className="tracking-label text-[0.62rem] font-medium text-gold-400">
                  {content.experienceTitle}
                </p>
                <ul className="mt-4 space-y-2.5">
                  {content.experience?.map((note) => (
                    <li
                      key={note.id}
                      className="flex gap-3 text-sm leading-relaxed text-paper/70"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-2 size-1 shrink-0 rounded-full bg-gold-400"
                      />
                      {pick(copy, note.textKey)}
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
        </div>
      }
      wide={
        content.servicesTitle ? (
          <SectorList
            title={content.servicesTitle}
            items={(content.services ?? []).map((entry) => ({
              id: entry.id,
              label: pick(copy, `services.${entry.labelKey}`),
              blurb: pick(copy, `services.${entry.blurbKey}`),
            }))}
          />
        ) : null
      }
    />
  );
}
