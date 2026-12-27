"use client";

import { useState, type RefObject } from "react";
import { Pause, Play } from "lucide-react";
import { useTranslations } from "next-intl";
import { startVideo } from "@/lib/motion/clip";

/**
 * Pauses the looping footage of one section (WCAG 2.2.2).
 *
 * The choice is stored as `data-motion-paused` on the section: `HeroVideo` and
 * `JourneyFilm` read it before moving, and the hero's scroll cue follows it in
 * CSS. Footage that is not on screen is marked `data-idle` and stays still.
 */
export function MotionPause({ rootRef }: { rootRef: RefObject<HTMLElement | null> }) {
  const t = useTranslations("A11y");
  const [paused, setPaused] = useState(false);
  const Icon = paused ? Play : Pause;

  const toggle = () => {
    const root = rootRef.current;
    if (!root) return;
    const next = !paused;
    root.toggleAttribute("data-motion-paused", next);
    for (const video of root.querySelectorAll("video")) {
      const isWanted = () =>
        !video.hasAttribute("data-idle") && !root.hasAttribute("data-motion-paused");
      if (next) video.pause();
      else if (isWanted()) void startVideo(video, isWanted).catch(() => undefined);
    }
    setPaused(next);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={t(paused ? "playVideo" : "pauseVideo")}
      className="grid size-9 shrink-0 cursor-pointer place-items-center border border-paper/40 bg-ink-950/50 text-paper transition-colors duration-fast ease-out-expo hover:border-gold-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400 motion-reduce:hidden noscript:hidden"
    >
      <Icon aria-hidden="true" className="size-4" />
    </button>
  );
}
