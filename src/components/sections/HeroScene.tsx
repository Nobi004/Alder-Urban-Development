"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import { Container } from "@/components/layout/Container";
import { Button } from "@/components/ui/Button";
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
  sectorsLabel: string;
  contactLabel: string;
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
  sectorsLabel,
  contactLabel,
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
      data-tone="dark"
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
          className="pointer-events-none absolute inset-x-0 top-0 h-28 md:h-44 bg-linear-to-b from-ink-950/85 via-ink-950/65 via-45% to-transparent"
        />
        {/* These two keep the copy legible over the footage. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/25 to-transparent max-md:from-28% max-md:via-ink-950/70 max-md:via-50% max-md:to-75%"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 start-0 w-3/5 bg-gradient-to-r from-ink-950/80 to-transparent max-md:hidden rtl:bg-gradient-to-l"
        />
        <div
          aria-hidden="true"
          className="film-grain pointer-events-none absolute inset-0 opacity-[0.1] mix-blend-overlay"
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
        className="relative z-10 pt-32 pb-8 md:pb-10"
      >
        {eyebrow && (
          <p
            style={delay(0.2)}
            className="motion-fade text-small font-medium text-gold-400"
          >
            {eyebrow}
          </p>
        )}

        <SplitReveal
          as="h1"
          by="char"
          id="hero-title"
          lines={headlineLines}
          className="mt-5 font-display text-display font-normal tracking-display"
        />

        <div data-hero-meta className="mt-8 md:mt-10">
          {statement && (
            <p style={delay(0.35)} className="motion-fade max-w-xl text-lead text-paper/90">
              {statement}
            </p>
          )}
          <div
            style={delay(0.45)}
            className="motion-fade mt-8 flex flex-wrap items-center gap-2 md:gap-4"
          >
            <Button href={{ pathname: "/", hash: "sectors" }} variant="solid">
              {sectorsLabel}
            </Button>
            <Button href={{ pathname: "/", hash: "contact" }} className="max-sm:[&_svg]:hidden">{contactLabel}</Button>
          </div>
        </div>

        {/* The exit fades this row; the focused button must stay visible. */}
        <div data-hero-indicator-wrap className="mt-10 has-focus-visible:opacity-100! md:mt-14">
          <div
            className="motion-fade flex items-center justify-between"
            style={delay(0.7)}
          >
            <ScrollIndicator label={scrollLabel} />
            <p className="hidden text-small text-paper/75 lg:block">{subtitle}</p>
            <Magnetic className="shrink-0">
              <MotionPause rootRef={rootRef} />
            </Magnetic>
          </div>
        </div>
      </Container>
    </section>
  );
}
