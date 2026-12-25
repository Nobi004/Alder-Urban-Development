"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import { Container } from "@/components/layout/Container";
import { MotionPause } from "@/components/media/MotionPause";
import { Magnetic } from "@/components/motion/Magnetic";
import { PointerGlow } from "@/components/motion/PointerGlow";
import { SplitReveal } from "@/components/motion/SplitReveal";
import { ScrollIndicator } from "@/components/ui/ScrollIndicator";
import { useHeroExit } from "./hero/useHeroExit";

interface HeroSceneProps {
  eyebrow: string;
  headlineLines: readonly string[];
  statement: string;
  subtitle: string;
  scrollLabel: string;
  /** Server-rendered media slot — see `HeroMedia`. */
  media: ReactNode;
}

/** Start time of one piece of supporting copy; read by `.motion-fade`. */
const delay = (seconds: number) =>
  ({ "--motion-delay": `${seconds}s` }) as CSSProperties;

/**
 * Cinematic hero.
 *
 * 1. **Entrance** — CSS (`src/styles/motion.css`), so it starts at first paint:
 *    shutters part from a gold horizon and the headline rises letter by
 *    letter (word by word in Arabic).
 * 2. **Exit** — `useHeroExit`, scrubbed and unpinned: the frame closes into a
 *    rounded window while the headline drifts apart.
 *
 * The two never animate the same element, so they cannot fight. Under reduced
 * motion neither runs and the finished frame is shown.
 */
export function HeroScene({
  eyebrow,
  headlineLines,
  statement,
  subtitle,
  scrollLabel,
  media,
}: HeroSceneProps) {
  const rootRef = useRef<HTMLElement>(null);
  useHeroExit(rootRef);

  return (
    // No scroll anchoring: Chrome would anchor to the scaled footage and shift
    // the page a little further on every reload.
    <section
      ref={rootRef}
      id="hero"
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-[100svh] [overflow-anchor:none] flex-col justify-end overflow-hidden bg-ink-950 text-paper"
    >
      <div data-hero-frame className="absolute inset-0 overflow-hidden">
        <div data-hero-media className="absolute inset-0 will-change-transform">
          {media}
        </div>

        {/* Keeps the fixed navigation legible over the footage. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-ink-950/85 via-ink-950/35 to-transparent"
        />
        {/* These two keep the copy legible over the footage. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/60 to-transparent opacity-80"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 start-0 w-2/3 bg-gradient-to-r from-ink-950/65 to-transparent rtl:bg-gradient-to-l"
        />
        <div
          aria-hidden="true"
          className="film-grain pointer-events-none absolute inset-0 opacity-[0.16] mix-blend-overlay"
        />
      </div>

      {/* Shutters for the opening. They rest outside the section, so without
          the animation they are simply not there. */}
      <div
        aria-hidden="true"
        className="motion-shutter pointer-events-none absolute inset-x-0 top-0 bottom-[calc(50%+2px)] -translate-y-full bg-ink-950"
      />
      <div
        aria-hidden="true"
        className="motion-shutter pointer-events-none absolute inset-x-0 top-[calc(50%+2px)] bottom-0 translate-y-full bg-ink-950"
      />

      {/* The horizon the shutters part from. Invisible once it has played. */}
      <div
        aria-hidden="true"
        className="motion-horizon pointer-events-none absolute inset-x-0 top-1/2 h-px bg-gold-400 opacity-0"
      />

      {/* A direct child, so it also hears the mouse over the copy. */}
      <PointerGlow className="z-[2]" />

      <Container
        data-hero-content
        className="relative z-10 pt-32 pb-14 md:pb-16"
      >
        <p
          style={delay(0.2)}
          className="motion-fade tracking-label text-[0.66rem] font-medium text-gold-400"
        >
          {eyebrow}
        </p>

        <SplitReveal
          as="h1"
          by="char"
          id="hero-title"
          lines={headlineLines}
          className="mt-7 font-display text-[clamp(min(2.6rem,11vw),9vw,7.5rem)] leading-[0.94] font-light tracking-display rtl:leading-[1.14]"
        />

        <div data-hero-meta className="mt-9 border-t border-paper/15 pt-7">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-10">
            <p
              style={delay(0.35)}
              className="motion-fade max-w-md font-display text-[clamp(1.1rem,1.9vw,1.55rem)] leading-snug text-paper/90"
            >
              {statement}
            </p>
            <p
              style={delay(0.4)}
              className="motion-fade tracking-label text-[0.6rem] text-ink-100 md:text-end"
            >
              {subtitle}
            </p>
          </div>
        </div>

        {/* The exit fades this row; the focused button must stay visible. */}
        <div data-hero-indicator-wrap className="mt-10 has-focus-visible:opacity-100!">
          <div
            className="motion-fade flex items-center justify-between"
            style={delay(0.7)}
          >
            <ScrollIndicator label={scrollLabel} />
            <Magnetic className="shrink-0">
              <MotionPause rootRef={rootRef} />
            </Magnetic>
          </div>
        </div>
      </Container>
    </section>
  );
}
