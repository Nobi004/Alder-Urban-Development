import { Container } from "@/components/layout/Container";
import { Section } from "@/components/layout/Section";
import { Reveal } from "@/components/motion/Reveal";
import { Button } from "@/components/ui/Button";
import { sectorPath } from "@/lib/config/site";
import { pick } from "@/lib/content/pick";
import { SectionHeader } from "@/components/ui/SectionHeader";
import type { SectorSceneProps } from "../sectorContent";
import { StationStory } from "./StationStory";

/** Fuel stations: the station stays in view while its services are read. */
export function FuelScene({ content, copy, moreLabel }: SectorSceneProps) {
  return (
    <Reveal>
      {/* The picture fills the section from edge to edge, so no padding. */}
      <Section
        id="fuel-stations"
        labelledBy="fuel-stations-title"
        tone="sand"
        className="pt-0 pb-20 md:pt-0 md:pb-32 lg:pb-0"
      >
        <Container>
          <StationStory
            alt={pick(copy, "pictureAlt")}
            intro={
              <SectionHeader
                id="fuel-stations-title"
                layout="stack"
                lines={content.headlineLines}
                lead={content.lead}
                body={content.body}
                action={<Button href={sectorPath("fuel-stations")}>{moreLabel}</Button>}
              />
            }
            title={content.servicesTitle}
            services={(content.services ?? []).map((entry) => ({
              id: entry.id,
              label: pick(copy, `services.${entry.labelKey}`, entry.labelKey),
              blurb: pick(copy, `services.${entry.blurbKey}`, entry.blurbKey),
            }))}
            notesTitle={content.experienceTitle}
            notes={(content.experience ?? []).map((note) => ({
              id: note.id,
              text: pick(copy, note.textKey, note.textKey),
            }))}
          />
        </Container>
      </Section>
    </Reveal>
  );
}
