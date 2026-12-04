"use client";

import { useRef, type ReactNode } from "react";
import { gsap, ScrollTrigger } from "@/lib/motion/gsap";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";
import { Container } from "@/components/layout/Container";
import { LineReveal } from "@/components/motion/LineReveal";
import { ScrollIndicator } from "@/components/ui/ScrollIndicator";

interface HeroSceneProps {
  eyebrow: string;
  headlineLines: readonly string[];
  statement: string;
  subtitle: string;
  scrollLabel: string;
  /** Server-rendered media slot — see `HeroMedia`. */
  media: ReactNode;
}

/**
 * Cinematic hero + the first ScrollTrigger sequence in the codebase.
 *
 * Motion contract
 * ---------------
 * 1. **Entrance** — a plain timeline (no trigger) that plays once on mount.
 *    Every `from()` renders its start state in a layout effect, i.e. before
 *    the browser paints, so there is never a flash of finished copy; and
 *    because the start state is applied by GSAP rather than CSS, a failed or
 *    skipped script leaves the content fully visible.
 * 2. **Scrub** — a single reversible `ScrollTrigger` spanning the hero, with
 *    `scrub: 0.6` for a little inertia. **No pinning, no scroll hijacking**:
 *    the page scrolls exactly as the user expects, and the hero simply
 *    responds to it.
 *
 * Both run inside one `gsap.matchMedia()` whose queries require
 * `(prefers-reduced-motion: no-preference)` — so a user who asked for reduced
 * motion gets *no* GSAP at all, rather than a degraded version of it. The
 * same call splits desktop (`full`) from mobile (`light`), where the parallax
 * distance and backdrop scale are cut to roughly 40% so a phone never has to
 * composite a full-screen transform at 60fps for a subtle effect.
 *
 * Cleanup: `gsap.matchMedia()` registers itself with the enclosing
 * `gsap.context` created by `useScopedGsap`, so unmounting — including the
 * locale switch, which remounts the whole tree — reverts every tween and
 * ScrollTrigger it created. The returned function only flips the flag that
 * guards the deferred `ScrollTrigger.refresh()`.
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

  useScopedGsap(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const q = <T extends Element = Element>(selector: string): T[] =>
        Array.from(root.querySelectorAll<T>(selector));

      const mm = gsap.matchMedia();

      mm.add(
        {
          full: "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
          light: "(max-width: 767px) and (prefers-reduced-motion: no-preference)",
        },
        (context) => {
          // Neither query matches when the user prefers reduced motion, so
          // this callback never runs at all in that case.
          const full = context.conditions?.full === true;
          const depth = full ? 1 : 0.4;
          let alive = true;

          /* ---------------------------------------------------------------
           * 1. Entrance
           * ------------------------------------------------------------- */
          gsap
            .timeline({ defaults: { ease: "expo.out" } })
            .from(q("[data-hero-eyebrow]"), {
              autoAlpha: 0,
              y: 18,
              duration: 0.7,
            })
            .from(
              q("[data-line]"),
              { yPercent: 120, duration: 1.15, stagger: 0.09 },
              "-=0.45",
            )
            .from(
              q("[data-hero-statement]"),
              { autoAlpha: 0, y: 16, duration: 0.85 },
              "-=0.68",
            )
            .from(
              q("[data-hero-sub]"),
              { autoAlpha: 0, y: 14, duration: 0.85 },
              "-=0.78",
            )
            .from(
              q("[data-hero-indicator]"),
              { autoAlpha: 0, duration: 0.9 },
              "-=0.55",
            );

          /* ---------------------------------------------------------------
           * 2. Hero → introduction (scrubbed, reversible, unpinned)
           * ------------------------------------------------------------- */
          gsap
            .timeline({
              defaults: { ease: "none" },
              scrollTrigger: {
                trigger: root,
                start: "top top",
                end: "bottom top",
                scrub: 0.6,
              },
            })
            // Media drifts down and eases up in scale — the classic parallax
            // read: the background is further away than the type.
            .fromTo(
              q("[data-hero-media]"),
              { yPercent: 0, scale: 1 },
              { yPercent: 14 * depth, scale: 1 + 0.06 * depth },
              0,
            )
            .to(q("[data-hero-content]"), { yPercent: -11 * depth }, 0)
            // Lines separate from one another so the headline reads as three
            // planes rather than one flat block. Targets the mask wrappers,
            // never `[data-line]`, so it cannot fight the entrance. Queries are
            // scoped to this section, so the intro's own line masks are never
            // picked up here.
            .to(
              q("[data-line-wrap]"),
              {
                yPercent: (index: number) => -(6 + index * 7) * depth,
                stagger: 0.02,
              },
              0,
            )
            .to(q("[data-hero-scrim-bottom]"), { opacity: 1 }, 0)
            .to(q("[data-hero-indicator-wrap]"), { autoAlpha: 0 }, 0);

          /* ---------------------------------------------------------------
           * 3. Fonts settle after first paint — `next/font` swaps the family
           *    in, which can shift the hero's height and therefore the
           *    trigger's start/end. Re-measure once, and never after unmount.
           * ------------------------------------------------------------- */
          void document.fonts.ready.then(() => {
            if (alive) ScrollTrigger.refresh();
          });

          return () => {
            alive = false;
          };
        },
      );
    },
    { scope: rootRef },
  );

  return (
    <section
      ref={rootRef}
      id="hero"
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden bg-ink-950 text-paper"
    >
      {/* Media layer — drifts under the scrub. */}
      <div
        data-hero-media
        className="absolute inset-0 will-change-transform"
      >
        {media}
      </div>

      {/* Top scrim keeps the fixed navigation legible over any future
          photography, not just over today's dark fallback. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-44 bg-gradient-to-b from-ink-950/85 via-ink-950/35 to-transparent"
      />

      {/* Bottom scrim deepens as the hero leaves, so the hand-off to the
          introduction always lands on a dark surface. */}
      <div
        aria-hidden="true"
        data-hero-scrim-bottom
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-ink-950 via-ink-950/60 to-transparent opacity-[0.45]"
      />

      <div
        aria-hidden="true"
        className="film-grain pointer-events-none absolute inset-0 z-[2] opacity-[0.16] mix-blend-overlay"
      />

      <Container
        data-hero-content
        className="relative z-10 pt-32 pb-14 will-change-transform md:pb-16"
      >
        <p
          data-hero-eyebrow
          className="tracking-label text-[0.66rem] font-medium text-brass-400"
        >
          {eyebrow}
        </p>

        <LineReveal
          as="h1"
          id="hero-title"
          lines={headlineLines}
          className="mt-7 font-display text-[clamp(2.6rem,9vw,7.5rem)] leading-[0.94] font-light tracking-display rtl:leading-[1.14]"
        />

        <div data-hero-meta className="mt-9 border-t border-paper/15 pt-7">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-10">
            <p
              data-hero-statement
              className="max-w-md font-display text-[clamp(1.1rem,1.9vw,1.55rem)] leading-snug text-paper/90"
            >
              {statement}
            </p>
            <p
              data-hero-sub
              className="tracking-label text-[0.6rem] text-ink-300 md:text-end"
            >
              {subtitle}
            </p>
          </div>
        </div>

        <div data-hero-indicator-wrap className="mt-10">
          <div data-hero-indicator>
            <ScrollIndicator label={scrollLabel} />
          </div>
        </div>
      </Container>
    </section>
  );
}
