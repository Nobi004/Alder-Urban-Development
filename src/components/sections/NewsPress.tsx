"use client";

import { useRef, type ReactNode } from "react";
import { gsap } from "@/lib/motion/gsap";
import { DURATION, EASE, MEDIA } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";

/** Seconds the gold roller takes to cross the large picture. */
const PRINT = DURATION.reveal * 2;
/** Pixels a story slides. Never more than the page margin on a phone. */
const SLIDE = 24;

/**
 * Prints the news. Every `[data-story]` arrives as grey newsprint; when it is
 * well on screen a gold roller runs down its picture and lays the colour, and
 * its date and title slide into place. Plays once. The text itself never hides.
 */
export function NewsPress({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useScopedGsap(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const direction = getComputedStyle(root).direction === "rtl" ? -1 : 1;

      gsap.matchMedia().add(MEDIA.any, () => {
        gsap.utils.toArray<HTMLElement>("[data-story]", root).forEach((story, index) => {
          const print = index === 0 ? PRINT : PRINT * 0.75;
          const timeline = gsap.timeline({
            // Stories side by side print one after the other.
            delay: (index % 3) * 0.2,
            scrollTrigger: { trigger: story, start: "top 65%", once: true },
          });

          const newsprint = story.querySelector("[data-newsprint]");
          if (newsprint) {
            // Not hidden by CSS alone: without motion there is only the picture.
            gsap.set([newsprint, story.querySelector("[data-roller]")], { visibility: "visible" });
            timeline
              .fromTo(
                newsprint,
                { clipPath: "inset(-2% 0% 0% 0%)" },
                { clipPath: "inset(102% 0% 0% 0%)", duration: print, ease: "power2.inOut" },
                0,
              )
              .fromTo(
                story.querySelector("[data-roller]"),
                { yPercent: -2 },
                { yPercent: 102, duration: print, ease: "power2.inOut" },
                0,
              )
              .fromTo(
                story.querySelector("[data-sheet]"),
                { scale: 1.12 },
                { scale: 1, duration: print + DURATION.slow, ease: EASE.out },
                0,
              )
              .set(newsprint, { visibility: "hidden" }, print)
              // Its glow trails behind it, so it has to leave too.
              .to(story.querySelector("[data-roller]"), { autoAlpha: 0, duration: DURATION.slow }, print - 0.3);
          }

          timeline
            .fromTo(
              story.querySelectorAll("[data-tick]"),
              { scaleX: 0 },
              { scaleX: 1, duration: DURATION.reveal, ease: EASE.out },
              print * 0.4,
            )
            .fromTo(
              story.querySelectorAll("[data-slide]"),
              { x: direction * SLIDE },
              { x: 0, duration: DURATION.reveal, ease: EASE.out, stagger: 0.12 },
              print * 0.4,
            );
        });
      });
    },
    { scope: rootRef },
  );

  return <div ref={rootRef}>{children}</div>;
}

/** The frame a story's picture is printed in. */
export function NewsPrint({ children }: { children: ReactNode }) {
  return (
    <div className="relative self-start overflow-hidden">
      <div data-sheet>{children}</div>
      <div
        data-newsprint
        aria-hidden="true"
        className="newsprint pointer-events-none invisible absolute inset-0"
      />
      <div data-roller aria-hidden="true" className="pointer-events-none invisible absolute inset-0">
        <span className="absolute inset-x-0 bottom-full h-28 bg-linear-to-t from-gold-400/45 to-transparent" />
        <span className="absolute inset-x-0 top-0 h-1 bg-gold-400" />
      </div>
    </div>
  );
}
