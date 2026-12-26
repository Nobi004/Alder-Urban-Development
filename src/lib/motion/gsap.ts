/**
 * Single registration point for GSAP plugins.
 *
 * Components must import `gsap` / `ScrollTrigger` / `useGSAP` from this module
 * and never from `gsap` directly, so that:
 *   - ScrollTrigger is registered exactly once,
 *   - the module is safe to import from Server Components (the registration
 *     block is guarded by `typeof window`),
 *   - the animation layer can be swapped or instrumented in one place.
 */
"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);

  // After a resize, a smoothed (`scrub: <seconds>`) effect whose range has moved
  // away can keep its old state until the visitor scrolls into it again.
  // Positions are fresh here, so put each one where the page says it belongs.
  ScrollTrigger.addEventListener("refresh", () => {
    for (const { animation, progress, vars } of ScrollTrigger.getAll()) {
      if (typeof vars.scrub !== "number" || !animation) continue;
      if (Math.abs(animation.progress() - progress) > 0.001) animation.progress(progress);
    }
  });
}

export { gsap, ScrollTrigger, useGSAP };
