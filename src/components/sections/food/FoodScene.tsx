import { Container } from "@/components/layout/Container";
import { Section } from "@/components/layout/Section";
import { CursorLabel } from "@/components/motion/CursorLabel";
import { Reveal } from "@/components/motion/Reveal";
import { Button } from "@/components/ui/Button";
import { sectorPath } from "@/lib/config/site";
import { pick } from "@/lib/content/pick";
import { Gallery, type GalleryItem } from "@/components/ui/Gallery";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { foodCategoryPictures } from "@/lib/demo";
import { SectorList } from "../SectorList";
import type { SectorSceneProps } from "../sectorContent";

interface FoodSceneProps extends SectorSceneProps {
  gallery: {
    items: readonly GalleryItem[];
    previousLabel: string;
    nextLabel: string;
    playLabel: string;
    pauseLabel: string;
    statusTemplate: string;
    /** One word, shown beside the cursor. */
    dragLabel: string;
  };
}

/** Food supply chain: three filmed stages in one strip, then what we handle. */
export function FoodScene({ content, copy, moreLabel, gallery }: FoodSceneProps) {
  return (
    <Reveal>
      <Section id="food-supply-chain" labelledBy="food-supply-chain-title" tone="light">
        <Container>
          <SectionHeader
            id="food-supply-chain-title"
            lines={content.headlineLines}
            lead={content.lead}
            body={content.body}
            action={<Button href={sectorPath("food-supply-chain")}>{moreLabel}</Button>}
          />
          <div className="relative mt-12 md:mt-16">
            <Gallery
              items={gallery.items}
              label={content.galleryTitle || ""}
              previousLabel={gallery.previousLabel}
              nextLabel={gallery.nextLabel}
              playLabel={gallery.playLabel}
              pauseLabel={gallery.pauseLabel}
              statusTemplate={gallery.statusTemplate}
            />
            <CursorLabel text={gallery.dragLabel} />
          </div>
          {content.categoriesTitle && (content.categories ?? []).length > 0 && (
            <div className="mt-14 md:mt-20">
              <SectorList
                title={content.categoriesTitle}
                items={(content.categories ?? []).map((entry, index) => ({
                  id: entry.id,
                  picture: foodCategoryPictures[index % foodCategoryPictures.length],
                  label: pick(copy, `categories.${entry.labelKey}`, entry.labelKey),
                  blurb: pick(copy, `categories.${entry.blurbKey}`, entry.blurbKey),
                }))}
              />
            </div>
          )}
        </Container>
      </Section>
    </Reveal>
  );
}
