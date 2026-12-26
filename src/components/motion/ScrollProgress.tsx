"use client";

import { useRef } from "react";
import { gsap } from "@/lib/motion/gsap";
import { EASE, MEDIA, SCRUB } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";

/**
 * A thin gold line that grows from the reading side as the page is scrolled.
 *
 * Place it inside the fixed header: it hangs just below the lower edge, so
 * when the header slides up by its own height the line stops at the very top
 * of the screen and stays visible.
 */
export function ScrollProgress() {
  const lineRef = useRef<HTMLSpanElement>(null);

  useScopedGsap(() => {
    const line = lineRef.current;
    if (!line) return;

    gsap.matchMedia().add(MEDIA.any, () => {
      const grow = gsap.quickTo(line, "scaleX", { duration: SCRUB, ease: EASE.out });
      let max = 0;

      const update = () => {
        // Clamped: iOS reports positions outside the page while it bounces.
        grow(max > 0 ? gsap.utils.clamp(0, 1, window.scrollY / max) : 0);
      };
      // Measured only when a size changes, so scrolling never forces a layout.
      const measure = () => {
        max = document.documentElement.scrollHeight - window.innerHeight;
        update();
      };

      // The body grows with late images and pinned scenes, without a window
      // resize. The observer also reports once at the start.
      const observer = new ResizeObserver(measure);
      observer.observe(document.body);
      window.addEventListener("resize", measure, { passive: true });
      window.addEventListener("scroll", update, { passive: true });

      return () => {
        observer.disconnect();
        window.removeEventListener("resize", measure);
        window.removeEventListener("scroll", update);
      };
    });
  });

  return (
    // The extra 1px clears the header's border, which would otherwise take half
    // of the line off screen with it. `transform`, not `scale-x-0`: GSAP
    // animates `transform`, and Tailwind's `scale` would multiply it by zero.
    <span
      ref={lineRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-[calc(100%+1px)] h-0.5 origin-left transform-[scaleX(0)] bg-gold-500 motion-reduce:hidden rtl:origin-right"
    />
  );
}
