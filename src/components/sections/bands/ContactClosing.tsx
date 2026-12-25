"use client";

import { useRef } from "react";
import { gsap } from "@/lib/motion/gsap";
import { DURATION, EASE, MEDIA, SCRUB } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";
import { Container } from "@/components/layout/Container";
import { PointerGlow } from "@/components/motion/PointerGlow";

interface ContactClosingProps {
  id: string;
  labelledBy: string;
  headlineLines: readonly string[];
  body: string;
  note: string;
}

/** Where the headline's bottom edge sits (share of the screen) when full. */
const FILLED_AT = 0.55;
/** Share of the scroll range the frame takes, so it closes before the end. */
const FRAME_SHARE = 0.9;

/**
 * Clip for one gold line. `hidden` is measured from the inline end. The
 * negative sides leave room for descenders, Arabic dots and overhanging
 * strokes, which would otherwise be cut; 105% closes the clip completely.
 */
function goldClip(hidden: "105%" | "-5%", rtl: boolean): string {
  return rtl
    ? `inset(-30% -5% -30% ${hidden})`
    : `inset(-30% ${hidden} -30% -5%)`;
}

/**
 * Closing scene: the contact section as a full-width dark finale.
 *
 * While the section scrolls in, the very large headline fills with gold line
 * by line and a thin gold frame closes around the content. Both are scrubbed
 * and reversible. The server renders the finished state, so without
 * JavaScript or with reduced motion the headline is gold and the frame whole.
 *
 * No form and no channel is invented: the note states plainly that contact
 * details will be published here.
 */
export function ContactClosing({
  id,
  labelledBy,
  headlineLines,
  body,
  note,
}: ContactClosingProps) {
  const rootRef = useRef<HTMLElement>(null);

  useScopedGsap(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const heading = root.querySelector<HTMLElement>("h2");
      if (!heading) return;

      const q = gsap.utils.selector(root);

      gsap.matchMedia().add(MEDIA.any, () => {
        const rtl = getComputedStyle(root).direction === "rtl";
        const goldLines = q("[data-gold-line]");
        const lineShare = 1 / Math.max(goldLines.length, 1);

        /*
         * Finish at the first of three moments: the headline reaches
         * `FILLED_AT`; the section's bottom meets the screen's bottom, which
         * can always be reached; or a link to this section has landed, so
         * the headline never rests half filled.
         */
        const end = () => {
          const section = root.getBoundingClientRect();
          const { bottom } = heading.getBoundingClientRect();
          const screen = window.innerHeight;
          const landing =
            parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
          const positions = [
            screen * FILLED_AT,
            screen - (section.bottom - bottom),
            landing + (bottom - section.top),
          ];
          return `bottom ${Math.ceil(Math.max(...positions))}px`;
        };

        // `fromTo` throughout: a refresh partway must not record a half-drawn
        // state as the start.
        const tl = gsap.timeline({
          defaults: { ease: EASE.scrub },
          scrollTrigger: {
            trigger: heading,
            start: "top bottom",
            end,
            scrub: SCRUB,
            invalidateOnRefresh: true,
          },
        });

        goldLines.forEach((line, index) => {
          tl.fromTo(
            line,
            { clipPath: goldClip("105%", rtl) },
            { clipPath: goldClip("-5%", rtl), duration: lineShare },
            index * lineShare,
          );
        });

        // Two strokes leave the top start corner and meet at the opposite one.
        const side = FRAME_SHARE / 2;
        tl.fromTo(q("[data-frame-top]"), { scaleX: 0 }, { scaleX: 1, duration: side }, 0)
          .fromTo(q("[data-frame-start]"), { scaleY: 0 }, { scaleY: 1, duration: side }, 0)
          .fromTo(q("[data-frame-end]"), { scaleY: 0 }, { scaleY: 1, duration: side }, side)
          .fromTo(q("[data-frame-bottom]"), { scaleX: 0 }, { scaleX: 1, duration: side }, side);

        // Opacity only, not `visibility`, so screen readers can always reach
        // this copy.
        gsap.from(q("[data-contact-body], [data-contact-note]"), {
          opacity: 0,
          y: 18,
          duration: DURATION.reveal,
          stagger: 0.15,
          ease: EASE.out,
          scrollTrigger: {
            trigger: heading,
            start: "clamp(bottom 85%)",
            once: true,
          },
        });
      });
    },
    { scope: rootRef },
  );

  return (
    <section
      id={id}
      ref={rootRef}
      aria-labelledby={labelledBy}
      className="relative overflow-hidden bg-ink-950 py-28 md:py-40"
    >
      {/* Gold light pool: same geometry as the hero, so the finale echoes the
          opening frame. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(120% 90% at var(--hero-glow-x, 18%) 100%, rgba(216, 165, 49, 0.20) 0%, rgba(216, 165, 49, 0.06) 34%, transparent 62%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(125% 100% at 50% 55%, transparent 42%, rgba(0, 0, 0, 0.6) 100%)",
        }}
      />

      <PointerGlow />

      {/* A little wider than `Container`, so it stays near the text on very wide
          screens. Opaque gold: see-through bars would show brighter dots where they
          cross at the corners. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3 mx-auto max-w-[84rem] sm:inset-4 lg:inset-8"
      >
        <span
          data-frame-top
          className="absolute inset-x-0 top-0 h-px origin-left bg-gold-500 rtl:origin-right"
        />
        <span
          data-frame-start
          className="absolute inset-y-0 start-0 w-px origin-top bg-gold-500"
        />
        <span
          data-frame-end
          className="absolute inset-y-0 end-0 w-px origin-top bg-gold-500"
        />
        <span
          data-frame-bottom
          className="absolute inset-x-0 bottom-0 h-px origin-left bg-gold-500 rtl:origin-right"
        />
      </div>

      <Container className="relative">
        <h2
          id={labelledBy}
          className="font-display text-[clamp(3rem,11vw,11rem)] leading-[0.95] font-light tracking-display rtl:text-[clamp(2.6rem,9vw,9rem)] rtl:leading-[1.25]"
        >
          {headlineLines.map((line, index) => (
            // Both copies share one grid cell, so they wrap the same way. The
            // cell is as wide as the words, so the fill never crosses blank
            // space.
            <span key={index} className="grid w-fit">
              {/* Opaque grey: see-through Arabic letters show their joins. */}
              <span className="col-start-1 row-start-1 text-ink-500">
                {line}
              </span>
              <span
                aria-hidden="true"
                data-gold-line
                className="pointer-events-none col-start-1 row-start-1 text-gold-400 select-none"
              >
                {line}
              </span>
            </span>
          ))}
        </h2>

        <p
          data-contact-body
          className="mt-8 max-w-xl text-[1.05rem] leading-relaxed text-paper/75 md:text-lg"
        >
          {body}
        </p>
        <p
          data-contact-note
          className="mt-5 max-w-md text-sm leading-relaxed text-paper/50"
        >
          {note}
        </p>
      </Container>
    </section>
  );
}
