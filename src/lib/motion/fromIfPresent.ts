import type { gsap } from "./gsap";

/**
 * Append a `.from()` tween only when the selector matched nodes — GSAP
 * logs a console warning ("GSAP target … not found") for every empty
 * target list, and `NewsBand` has no `[data-band-item]` nodes while the
 * news API is empty.
 */
export function fromIfPresent(
  timeline: gsap.core.Timeline,
  targets: NodeListOf<Element>,
  vars: gsap.TweenVars,
  position?: gsap.Position,
) {
  if (targets.length > 0) {
    timeline.from(targets, vars, position);
  }
}
