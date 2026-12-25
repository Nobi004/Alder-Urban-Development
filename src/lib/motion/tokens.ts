/**
 * Shared motion values. `EASE` and `DURATION` mirror `src/styles/tokens.css`.
 * Effects use these, never their own numbers, so the page moves as one piece.
 */

/** GSAP ease names. */
export const EASE = {
  /** Entrances. */
  out: "expo.out",
  /** Anything tied to scroll. */
  scrub: "none",
} as const;

/** Seconds. */
export const DURATION = {
  fast: 0.15,
  base: 0.3,
  slow: 0.7,
  /** One headline line or image reveal. */
  reveal: 0.9,
} as const;

/** Seconds the page takes to catch up with the scroll position. */
export const SCRUB = 0.6;

const MOTION_OK = "(prefers-reduced-motion: no-preference)";

/**
 * Media queries for `gsap.matchMedia()`. All require that the visitor has not
 * asked for reduced motion, so nothing runs for those who have.
 */
export const MEDIA = {
  any: MOTION_OK,
  phone: `(max-width: 767px) and ${MOTION_OK}`,
  tabletUp: `(min-width: 768px) and ${MOTION_OK}`,
  /** Wide screen with a mouse: smooth scroll, pinning, cursor effects. */
  desktop: `(min-width: 1024px) and (hover: hover) and (pointer: fine) and ${MOTION_OK}`,
} as const;
