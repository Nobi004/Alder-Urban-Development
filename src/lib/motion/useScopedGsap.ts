"use client";

/**
 * The one hook components use for GSAP work.
 *
 * `useGSAP` creates a scoped `gsap.context` around the callback and reverts
 * every tween / timeline / ScrollTrigger it created on unmount and on
 * dependency change. That is what keeps pinned and scrubbed sections from
 * leaking when the locale changes or the user navigates away.
 *
 * Import it from here, never from `@gsap/react` directly, so plugin
 * registration (see `./gsap.ts`) is guaranteed to have run first.
 */
export { useGSAP as useScopedGsap } from "./gsap";
