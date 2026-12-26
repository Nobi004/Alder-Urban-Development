/**
 * Content page resolver — fetches all published content blocks needed for
 * the homepage (hero, intro, three sector scenes) in both locales and
 * parses them into typed models.
 *
 * Server Components call this directly. Results are not cached
 * (`cache: "no-store"` in repository) so every render reflects the latest
 * published content. When a block is published/unpublished/deleted, FastAPI
 * calls the revalidation webhook which revalidates both locales, so the
 * next server render picks up the change.
 */

import type { ContentPage, SectorSceneContent } from "@/lib/api/content";
import { parseHeroContent, parseIntroContent, parseSectorSceneContent } from "@/lib/api/content";
import { getContentBlock } from "@/lib/api/repository";

const HERO_BLOCK = { blockType: "hero", entityId: "" };
const INTRO_BLOCK = { blockType: "intro", entityId: "" };
const SECTOR_BLOCKS = ["food", "hospitality", "fuel"] as const;

export async function getContentPage(locale: string): Promise<ContentPage> {
  const [heroBlock, introBlock, ...sectorBlocks] = await Promise.all([
    getContentBlock(HERO_BLOCK.blockType, HERO_BLOCK.entityId, locale),
    getContentBlock(INTRO_BLOCK.blockType, INTRO_BLOCK.entityId, locale),
    ...SECTOR_BLOCKS.map((entityId) =>
      getContentBlock("sector_scene", entityId, locale),
    ),
  ]);

  return {
    hero: heroBlock ? parseHeroContent(heroBlock.content) : null,
    intro: introBlock ? parseIntroContent(introBlock.content) : null,
    sectorScenes: Object.fromEntries(
      SECTOR_BLOCKS.map((key, index) => [
        key,
        sectorBlocks[index]
          ? parseSectorSceneContent(sectorBlocks[index].content)
          : null,
      ]),
    ) as Record<string, SectorSceneContent | null>,
  };
}
