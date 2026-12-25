import { Container } from "@/components/layout/Container";
import { Section } from "@/components/layout/Section";
import { CursorLabel } from "@/components/motion/CursorLabel";
import { Reveal } from "@/components/motion/Reveal";
import { Gallery, type GalleryItem } from "@/components/ui/Gallery";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { SectorList } from "../SectorList";
import { pick, type SectorSceneProps } from "../sectorContent";

interface FoodSceneProps extends SectorSceneProps {
  gallery: {
    items: readonly GalleryItem[];
    previousLabel: string;
    nextLabel: string;
    statusTemplate: string;
    /** One word, shown beside the cursor. */
    dragLabel: string;
  };
}

/** Food supply chain: a wide strip of pictures, then what we handle. */
export function FoodScene({ content, copy, gallery }: FoodSceneProps) {
  return (
    <Reveal>
      <Section id="food-supply-chain" labelledBy="food-supply-chain-title" tone="light">
        <Container>
          <SectionHeader
            id="food-supply-chain-title"
            lines={content.headlineLines}
            lead={content.lead}
            body={content.body}
          />
          <div className="relative mt-12 md:mt-16">
            <Gallery
              items={gallery.items}
              label={content.galleryTitle || ""}
              previousLabel={gallery.previousLabel}
              nextLabel={gallery.nextLabel}
              statusTemplate={gallery.statusTemplate}
            />
            <CursorLabel text={gallery.dragLabel} />
          </div>
          {content.categoriesTitle && (content.categories ?? []).length > 0 && (
            <div className="mt-14 md:mt-20">
              <SectorList
                title={content.categoriesTitle}
                items={(content.categories ?? []).map((entry) => ({
                  id: entry.id,
                  label: pick(copy, `categories.${entry.labelKey}`),
                  blurb: pick(copy, `categories.${entry.blurbKey}`),
                }))}
              />
            </div>
          )}
        </Container>
      </Section>
    </Reveal>
  );
}
