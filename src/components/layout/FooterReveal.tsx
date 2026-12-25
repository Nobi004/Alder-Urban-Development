"use client";

import { useRef, type ReactNode } from "react";
import { gsap } from "@/lib/motion/gsap";
import { DURATION, EASE, MEDIA, SCRUB } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";

interface FooterRevealProps {
  children: ReactNode;
  /** Brand short name. Always Latin, in both languages. */
  wordmark: string;
}

/** How far up the content starts, in percent of the footer's height. */
const SHIFT = -25;

/**
 * Pixels before the page end where both effects are due. A phone browser that
 * hides its toolbar makes the screen taller, so the last part of the measured
 * scroll range can never be reached.
 */
const TOOLBAR_ROOM = 120;

/** Share of the wordmark's height on screen when its letters start to rise. */
const WORDMARK_SEEN = 0.4;

/** Seconds between two letters. */
const LETTER_STAGGER = 0.08;

/**
 * Makes the footer feel uncovered from beneath the section above, and ends it
 * with a very large wordmark whose letters rise out of a mask.
 *
 * The server renders the final state. Effects are only added while the footer
 * is still below the screen, so without JavaScript, with reduced motion, or on
 * a page too short to scroll, nothing is shifted or hidden.
 */
export function FooterReveal({ children, wordmark }: FooterRevealProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useScopedGsap(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const inner = root.querySelector<HTMLElement>("[data-footer-inner]");
      const mask = root.querySelector<HTMLElement>("[data-footer-wordmark]");
      if (!inner || !mask) return;

      gsap.matchMedia().add(
        { any: MEDIA.any, shifts: MEDIA.tabletUp },
        (context) => {
          let shift: gsap.core.Tween | undefined;
          let letters: gsap.core.Tween | undefined;

          const build = () => {
            if (context.conditions?.shifts) {
              // The root is the trigger because it never moves itself.
              shift = gsap.fromTo(
                inner,
                { yPercent: SHIFT },
                {
                  yPercent: 0,
                  ease: EASE.scrub,
                  scrollTrigger: {
                    trigger: root,
                    start: "top bottom",
                    end: `clamp(bottom bottom+=${TOOLBAR_ROOM})`,
                    scrub: SCRUB,
                    invalidateOnRefresh: true,
                  },
                },
              );
            }

            letters = gsap.fromTo(
              mask.children,
              { yPercent: 110 },
              {
                yPercent: 0,
                duration: DURATION.reveal,
                stagger: LETTER_STAGGER,
                ease: EASE.out,
                scrollTrigger: {
                  trigger: root,
                  // Counted from the footer's bottom: the mask itself is moved
                  // by the shift, so it cannot be measured.
                  start: () => {
                    const unseen = mask.offsetHeight * (1 - WORDMARK_SEEN);
                    return `bottom bottom+=${Math.round(Math.max(unseen, TOOLBAR_ROOM))}`;
                  },
                  invalidateOnRefresh: true,
                },
              },
            );
          };

          const update = () => {
            if (letters) {
              for (const tween of [shift, letters]) {
                tween?.scrollTrigger?.refresh();
                tween?.scrollTrigger?.update();
              }
            } else if (root.getBoundingClientRect().top >= window.innerHeight) {
              context.add(build);
            }
          };
          update();

          // The footer stays mounted between pages, and each page has another
          // height. ScrollTrigger only re-measures by itself on window resize.
          const observer = new ResizeObserver(update);
          observer.observe(document.body);

          // A shifted link can be clipped, and the browser scrolls to where it
          // is now, not to where it will end. Keyboard focus therefore puts the
          // content in its final place for good. Mouse focus must not: the link
          // would move away between press and release.
          const onFocus = ({ target }: FocusEvent) => {
            if (!shift || !(target instanceof HTMLElement)) return;
            if (!target.matches(":focus-visible")) return;
            shift.scrollTrigger?.kill();
            shift.kill();
            shift = undefined;
            gsap.set(inner, { clearProps: "transform" });
            target.scrollIntoView({ block: "nearest" });
          };
          root.addEventListener("focusin", onFocus);

          return () => {
            observer.disconnect();
            root.removeEventListener("focusin", onFocus);
          };
        },
      );
    },
    { scope: rootRef },
  );

  return (
    // `clip`, not `hidden`: a hidden box can still be scrolled by focus or
    // find-in-page, which would leave the content displaced.
    <div ref={rootRef} className="overflow-clip">
      <div data-footer-inner>
        {children}

        {/* Decorative: the logo above already names the company. The mask is
            shorter than the letters, so it also crops their feet slightly. */}
        <div
          aria-hidden="true"
          dir="ltr"
          data-footer-wordmark
          className="pointer-events-none flex h-[0.68em] justify-center overflow-clip font-latin-display text-[clamp(6rem,40vw,52rem)] leading-[0.86] font-light whitespace-nowrap select-none"
        >
          {Array.from(wordmark).map((letter, index) => (
            // Each letter carries the same vertical gradient, because a parent's
            // text gradient does not follow moving children. The padding keeps
            // overhanging strokes inside the painted box.
            <span
              key={index}
              className="-mx-[0.04em] block h-[0.86em] shrink-0 bg-linear-to-b from-gold-600/70 to-ink-900 bg-clip-text px-[0.04em] text-transparent"
            >
              {letter}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
