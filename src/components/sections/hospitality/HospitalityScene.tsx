import { sceneMedia } from "@/lib/config/site";
import { DemoLabel } from "@/components/ui/DemoLabel";
import { LineReveal } from "@/components/motion/LineReveal";
import { SectorScene } from "../SectorScene";
import { Doorway } from "./Doorway";
import { RoomStack } from "./RoomStack";
import { SceneIndex, pick, type SectorSceneProps } from "../sectorContent";

/** 03: Hospitality. */
export function HospitalityScene({ content, copy, demoLabel }: SectorSceneProps) {
  return (
    <SectorScene
      id="hospitality"
      labelledBy="hospitality-title"
      media={sceneMedia.hospitality}
      overlay={<Doorway />}
      panel={
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-6">
            <SceneIndex number={3} />
            <div className="mt-8"><DemoLabel text={demoLabel} /></div>

            <LineReveal
              as="h2"
              id="hospitality-title"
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
            {content.amenitiesTitle ? (
              <>
                <p className="tracking-label text-[0.62rem] font-medium text-gold-400">
                  {content.amenitiesTitle}
                </p>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {content.amenities?.map((amenity) => (
                    <li
                      key={amenity.id}
                      className="border border-white/15 px-3 py-1.5 text-[0.68rem] tracking-[0.14em] text-paper/75 uppercase rtl:tracking-normal"
                    >
                      {pick(copy, `amenities.${amenity.labelKey}`)}
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
        </div>
      }
      wide={
        content.roomsTitle ? (
          <RoomStack
            title={content.roomsTitle}
            rooms={(content.rooms ?? []).map((room) => ({
              id: room.id,
              name: pick(copy, `rooms.${room.nameKey}`),
              description: pick(copy, `rooms.${room.descKey}`),
              image: room.image,
              imageAlt: pick(copy, room.imageAltKey ?? ""),
            }))}
          />
        ) : null
      }
    />
  );
}
