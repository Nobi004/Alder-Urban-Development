import type { SectorSceneContent } from "@/lib/api/content";

/** What every sector scene receives from `HomeScenes`. */
export interface SectorSceneProps {
  content: SectorSceneContent;
  /** The sector's raw message block, for list labels and picture texts. */
  copy: Record<string, unknown>;
  /** The link to the sector's own page. */
  moreLabel: string;
}
