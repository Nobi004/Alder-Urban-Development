"use client";

import { useRef, type ReactNode } from "react";
import { gsap } from "@/lib/motion/gsap";
import { DURATION, EASE, MEDIA, SCRUB } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";

/** Pictures are this much larger than their frame, so they have room to move. */
const PICTURE_SCALE = 1.1;
/** Percent of its own height a picture travels while it crosses the screen. */
const PICTURE_TRAVEL = 4;

/**
 * The quiet motion shared by all sections: headline lines (`[data-line]`) rise
 * out of their masks, and pictures (`[data-picture]`) drift a little inside
 * their frames. Body copy, links and numbers never hide or wait.
 */
export function Reveal({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useScopedGsap(
    () => {
      const root = rootRef.current;
      if (!root) return;

      gsap.matchMedia().add(MEDIA.any, () => {
        // `SplitReveal` uses the same wrapper, but its own CSS entrance.
        for (const wrap of root.querySelectorAll("[data-line-wrap]:has([data-line])")) {
          gsap.from(wrap.querySelectorAll("[data-line]"), {
            yPercent: 118,
            duration: DURATION.reveal,
            ease: EASE.out,
            scrollTrigger: { trigger: wrap, start: "clamp(top 92%)", once: true },
          });
        }
      });

      gsap.matchMedia().add(MEDIA.tabletUp, () => {
        for (const picture of root.querySelectorAll("[data-picture]")) {
          gsap.fromTo(
            picture,
            { scale: PICTURE_SCALE, yPercent: -PICTURE_TRAVEL },
            {
              scale: PICTURE_SCALE,
              yPercent: PICTURE_TRAVEL,
              ease: EASE.scrub,
              scrollTrigger: {
                trigger: picture.parentElement,
                start: "top bottom",
                end: "bottom top",
                scrub: SCRUB,
              },
            },
          );
        }
      });
    },
    { scope: rootRef },
  );

  return <div ref={rootRef}>{children}</div>;
}
