import type { SectorSceneContent } from "@/lib/api/content";

/** What every sector scene receives from `HomeScenes`. */
export interface SectorSceneProps {
  content: SectorSceneContent;
  /** The sector's raw message block, for list labels. */
  copy: Record<string, unknown>;
  demoLabel: string;
}

/** Resolve a dotted key path (`rooms.deluxeKingName`) inside a raw block. */
export function pick(
  block: Record<string, unknown>,
  path: string,
  fallback: string = "",
): string {
  const value = path
    .split(".")
    .reduce<unknown>(
      (node, key) => (node as Record<string, unknown>)?.[key],
      block,
    );
  return typeof value === "string" ? value : fallback;
}

/** Two-digit section number with a hairline. */
export function SceneIndex({ number }: { number: number }) {
  return (
    <div className="flex items-center gap-6">
      <span className="font-display text-sm font-medium tracking-[0.3em] text-gold-400">
        {String(number).padStart(2, "0")}
      </span>
      <span aria-hidden="true" className="h-px flex-1 bg-white/15" />
    </div>
  );
}
