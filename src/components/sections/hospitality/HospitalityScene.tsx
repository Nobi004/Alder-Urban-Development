import { Container } from "@/components/layout/Container";
import { Section } from "@/components/layout/Section";
import { LineReveal } from "@/components/motion/LineReveal";
import { Reveal } from "@/components/motion/Reveal";
import { Picture } from "@/components/ui/Picture";
import { pick, type SectorSceneProps } from "../sectorContent";
import { RoomStack } from "./RoomStack";

/** Hospitality: the hotel across the whole screen, then its rooms. */
export function HospitalityScene({ content, copy }: SectorSceneProps) {
  const amenities = content.amenities ?? [];
  const rooms = content.rooms ?? [];

  return (
    <Reveal>
      <Section id="hospitality" labelledBy="hospitality-title" tone="dark" className="py-0 md:py-0">
        <div className="relative flex min-h-[78svh] items-end">
          <Picture
            src="/media/gallery/hospitality-3.jpg"
            alt={pick(copy, "heroAlt")}
            sizes="100vw"
            className="absolute inset-0"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-linear-to-t from-ink-950 via-ink-950/35 to-ink-950/10"
          />
          <Container className="relative pt-48 pb-10 md:pb-14">
            <LineReveal
              as="h2"
              id="hospitality-title"
              lines={content.headlineLines.filter(Boolean)}
              className="font-display text-h1 font-normal tracking-display"
            />
          </Container>
        </div>

        <Container className="pb-20 md:pb-32">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="max-w-[36rem] lg:col-span-7">
              <p className="text-lead text-pretty">{content.lead}</p>
              <p className="mt-4 text-body text-pretty text-muted">{content.body}</p>
            </div>
            {content.amenitiesTitle && amenities.length > 0 && (
              <div className="lg:col-span-5">
                <h3 className="text-small font-semibold text-accent">{content.amenitiesTitle}</h3>
                <ul className="mt-4 grid grid-cols-2 gap-x-8">
                  {amenities.map((amenity) => (
                    <li key={amenity.id} className="border-t border-line py-3 text-small">
                      {pick(copy, `amenities.${amenity.labelKey}`)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {content.roomsTitle && (
            <RoomStack
              title={content.roomsTitle}
              rooms={rooms.map((room) => ({
                id: room.id,
                name: pick(copy, `rooms.${room.nameKey}`),
                description: pick(copy, `rooms.${room.descKey}`),
                image: room.image,
                imageAlt: pick(copy, room.imageAltKey ?? ""),
                features: amenities
                  .filter(({ id }) => room.amenityIds?.includes(id))
                  .map(({ labelKey }) => pick(copy, `amenities.${labelKey}`))
                  .filter(Boolean),
              }))}
            />
          )}
        </Container>
      </Section>
    </Reveal>
  );
}
