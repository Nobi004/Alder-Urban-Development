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
}

export { gsap, ScrollTrigger, useGSAP };
