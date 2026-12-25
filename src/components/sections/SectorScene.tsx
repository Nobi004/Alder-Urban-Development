"use client";

import type { ReactNode } from "react";
import { useRef } from "react";
import { gsap } from "@/lib/motion/gsap";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";
import { MotionPause } from "@/components/media/MotionPause";
import { SceneMedia, type SceneMediaProps } from "@/components/media/SceneMedia";
import { Container } from "@/components/layout/Container";

interface SectorSceneProps {
  /** Anchor id, e.g. `food-supply-chain`. */
  id: string;
  /** Id of the heading that labels this section. */
  labelledBy: string;
  /** Sticky media layer (licensed footage — see `sceneMedia` in site config). */
  media: SceneMediaProps;
  /**
   * Editorial panel that scrolls up over the sticky video: index, demo chip,
   * headline, prose and the sector's demo blocks.
   */
  panel: ReactNode;
  /** Decoration on top of the footage, inside the sticky stage. */
  overlay?: ReactNode;
  /** Full-width block below the panel, for a scene driven by scroll. */
  wide?: ReactNode;
}

/**
 * One sector scene = a sticky 100svh media stage + a translucent editorial
 * panel that scrolls across it, with a transparent dwell spacer between the
 * two so the footage gets a full-screen moment before the copy arrives.
 *
 * Transitions between consecutive scenes are GSAP-scrubbed dissolves: each
 * section fades its own stage and panel in as it enters the viewport
 * (`top bottom` → `top top`) and out as it leaves (`bottom bottom` →
 * `bottom top`), so the outgoing scene and the incoming scene overlap for a
 * full viewport of scroll — a true cross-dissolve with no pinning, no
 * scroll hijacking and no layout tricks beyond CSS `position: sticky`.
 *
 * Under `prefers-reduced-motion` the matchMedia block never runs: sections
 * render at full opacity with static posters (SceneMedia already suppresses
 * video), so nothing is hidden and nothing animates.
 */
export function SectorScene({ id, labelledBy, media, panel, overlay, wide }: SectorSceneProps) {
  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useScopedGsap(
    () => {
      const root = rootRef.current;
      const stage = stageRef.current;
      const panel = panelRef.current;
      if (!root || !stage || !panel) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const fadeOut = (element: HTMLElement) =>
          gsap.fromTo(
            element,
            { opacity: 1 },
            {
              opacity: 0,
              ease: "none",
              // The tween only owns the exit window; the entry tween keeps
              // holding `1` until this one takes over.
              immediateRender: false,
              scrollTrigger: {
                trigger: root,
                start: "bottom bottom",
                end: "bottom top",
                scrub: true,
              },
            },
          );

        // Entry — the section rises over the page background while its
        // footage resolves from black.
        gsap.fromTo(
          stage,
          { opacity: 0 },
          {
            opacity: 1,
            ease: "none",
            scrollTrigger: {
              trigger: root,
              start: "top bottom",
              end: "top top",
              scrub: true,
            },
          },
        );
        gsap.fromTo(
          panel,
          { opacity: 0 },
          {
            opacity: 1,
            ease: "none",
            scrollTrigger: {
              trigger: root,
              start: "top bottom",
              end: "top 55%",
              scrub: true,
            },
          },
        );

        // Exit — cross-dissolves into the next scene over the same viewport
        // of scroll the incoming section uses to rise.
        fadeOut(stage);
        fadeOut(panel);
      });
    },
    { scope: rootRef },
  );

  return (
    <section
      id={id}
      ref={rootRef}
      aria-labelledby={labelledBy}
      className="relative bg-ink-950"
    >
      {/* Sticky footage stage — full-bleed, `svh` so mobile URL bars never
          crop it. */}
      <div ref={stageRef} className="sticky top-0 h-svh overflow-hidden">
        <SceneMedia {...media} />
        {overlay}
      </div>

      {/* Dwell spacer: transparent runway that keeps the panel below the
          fold for the first stretch of scroll, giving the video a
          full-screen beat of its own. The pause button rides at its end, on
          the footage and just above the panel. */}
      <div className="relative z-10 flex h-[65svh] items-end">
        <Container className="flex justify-end pb-6">
          <MotionPause rootRef={rootRef} />
        </Container>
      </div>

      {/* Editorial panel — scrolls up over the stuck footage; translucent so
          the video stays faintly visible behind the copy. */}
      <div
        ref={panelRef}
        className="relative z-10 border-t border-white/10 bg-ink-950/92 backdrop-blur-[2px]"
      >
        <Container className="py-20 md:py-28">{panel}</Container>
        {wide}
      </div>
    </section>
  );
}
