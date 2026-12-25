import { sceneMedia } from "@/lib/config/site";
import { DemoLabel } from "@/components/ui/DemoLabel";
import { Gallery, type GalleryItem } from "@/components/ui/Gallery";
import { CursorLabel } from "@/components/motion/CursorLabel";
import { LineReveal } from "@/components/motion/LineReveal";
import { SectorScene } from "../SectorScene";
import { SectorList } from "../SectorList";
import { SceneIndex, pick, type SectorSceneProps } from "../sectorContent";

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

/** 02: Food Supply Chain. */
export function FoodScene({ content, copy, demoLabel, gallery }: FoodSceneProps) {
  return (
    <SectorScene
      id="food-supply-chain"
      labelledBy="food-supply-chain-title"
      media={sceneMedia.food}
      panel={
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-6">
            <SceneIndex number={2} />
            <div className="mt-8"><DemoLabel text={demoLabel} /></div>

            <LineReveal
              as="h2"
              id="food-supply-chain-title"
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

          <div className="lg:col-span-5 lg:col-start-8">
            <div className="relative">
              <Gallery
                items={gallery.items}
                label={content.galleryTitle || ""}
                previousLabel={gallery.previousLabel}
                nextLabel={gallery.nextLabel}
                statusTemplate={gallery.statusTemplate}
                header={
                  <p className="tracking-label text-[0.62rem] font-medium text-gold-400">
                    {content.galleryTitle || ""}
                  </p>
                }
              />
              <CursorLabel text={gallery.dragLabel} />
            </div>
          </div>
        </div>
      }
      wide={
        content.categoriesTitle ? (
          <SectorList
            title={content.categoriesTitle}
            items={(content.categories ?? []).map((entry) => ({
              id: entry.id,
              label: pick(copy, `categories.${entry.labelKey}`),
              blurb: pick(copy, `categories.${entry.blurbKey}`),
            }))}
          />
        ) : null
      }
    />
  );
}
