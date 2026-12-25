"use client";

import { useRef } from "react";
import { gsap } from "@/lib/motion/gsap";
import { EASE, MEDIA, SCRUB } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";

/**
 * A thin gold line that draws itself downward across the join of two sections.
 *
 * Render it between them. It takes no height, and sits in the page margin,
 * beside the text and never over it.
 */
export function GoldThread() {
  const rootRef = useRef<HTMLDivElement>(null);

  useScopedGsap(() => {
    const root = rootRef.current;
    if (!root) return;

    gsap.matchMedia().add(MEDIA.any, () => {
      gsap.fromTo(
        root.firstElementChild,
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: EASE.scrub,
          // From the join entering at the bottom until it nears the middle.
          scrollTrigger: { trigger: root, start: "top 95%", end: "top 45%", scrub: SCRUB },
        },
      );
    });
  });

  return (
    <div ref={rootRef} aria-hidden="true" className="pointer-events-none relative z-20 h-0">
      <span className="absolute start-3 -top-[14svh] h-[28svh] w-px origin-top bg-linear-to-b from-transparent via-gold-500 to-transparent sm:start-5 lg:start-8" />
    </div>
  );
}
