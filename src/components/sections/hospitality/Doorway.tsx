"use client";

import { useRef } from "react";
import { gsap } from "@/lib/motion/gsap";
import { EASE, MEDIA, SCRUB } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";

/** The closed doorway, in percent of the stage. It stands on the bottom edge. */
const DOOR = {
  desktop: { width: 24, height: 62 },
  tablet: { width: 40, height: 62 },
  phone: { width: 56, height: 72 },
} as const;

/**
 * Timeline positions, in screens of scroll: 0 is the section's top edge
 * entering at the bottom of the screen, 1 is the stage sticking to the top.
 */
const OPEN_END = 1.45;

/**
 * Hospitality entrance: a gold outline draws a doorway, which then opens until
 * the hotel film fills the screen. Render it straight after `SceneMedia`.
 *
 * The film's clip and the outline share one timeline and use only percentages
 * of the same box (each bar sits in a full-stage layer, and the layer moves),
 * so they stay together at any size without measuring anything.
 *
 * The outline is invisible and the film unclipped until the script runs, so
 * nothing is hidden with reduced motion or without JavaScript.
 */
export function Doorway() {
  const rootRef = useRef<HTMLDivElement>(null);

  useScopedGsap(
    () => {
      const root = rootRef.current;
      const film = root?.previousElementSibling;
      const section = root?.closest("section");
      if (!root || !(film instanceof HTMLElement) || !section) return;

      const q = gsap.utils.selector(root);

      gsap.matchMedia().add(
        { desktop: MEDIA.desktop, tabletUp: MEDIA.tabletUp, phone: MEDIA.phone },
        (context) => {
          const { desktop, phone } = context.conditions ?? {};
          const door = phone ? DOOR.phone : desktop ? DOOR.desktop : DOOR.tablet;
          const side = (100 - door.width) / 2;
          const top = 100 - door.height;

          gsap.set(root, { "--door-side": `${side}%`, "--door-top": `${top}%` });

          // The section is the trigger because the stage itself is sticky.
          const timeline = gsap.timeline({
            defaults: { ease: EASE.scrub },
            scrollTrigger: {
              trigger: section,
              start: "top bottom",
              end: phone ? "top top" : `+=${OPEN_END * 100}%`,
              scrub: SCRUB,
            },
            // Fully open: drop the clip. Scrolling back sets it again.
            onComplete: () => {
              film.style.clipPath = "";
            },
          });

          /** Moves the clip and the three bars together, from door to screen. */
          const open = (at: number, duration: number) => {
            // The posts stand on the floor, so they grow from the bottom.
            const grow = { scaleY: 100 / door.height, duration };
            timeline
              .fromTo(
                film,
                { clipPath: `inset(${top}% ${side}% 0% ${side}%)` },
                { clipPath: "inset(0% 0% 0% 0%)", duration },
                at,
              )
              .fromTo(
                q("[data-door-left]"),
                { xPercent: 0, scaleY: 1 },
                { xPercent: -side, ...grow },
                at,
              )
              .fromTo(
                q("[data-door-right]"),
                { xPercent: 0, scaleY: 1 },
                { xPercent: side, ...grow },
                at,
              )
              .fromTo(
                q("[data-door-lintel]"),
                { yPercent: 0, scaleX: 1 },
                { yPercent: -top, scaleX: 100 / door.width, duration },
                at,
              );
          };

          /** `immediateRender: false`: the start value belongs to the tween before. */
          const fadeOut = (at: number, duration: number) =>
            timeline.fromTo(
              root,
              { opacity: 1 },
              { opacity: 0, duration, immediateRender: false },
              at,
            );

          // A tween, not a `set`: cleanup then puts the outline back to hidden.
          timeline.fromTo(root, { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.2);

          if (phone) {
            open(0.35, 0.65);
            fadeOut(0.8, 0.2);
            return;
          }

          // The stage is still fading in while it rises, so the drawing waits
          // until it is half visible, and ends as the stage sticks.
          timeline
            .fromTo(
              q("[data-door-left] > *"),
              { scaleY: 0 },
              { scaleY: 1, duration: 0.2 },
              0.5,
            )
            .fromTo(
              q("[data-door-lintel] > *"),
              { scaleX: 0 },
              { scaleX: 1, duration: 0.12 },
              0.7,
            )
            .fromTo(
              q("[data-door-right] > *"),
              { scaleY: 0 },
              { scaleY: 1, duration: 0.18 },
              0.82,
            );
          open(1, OPEN_END - 1);
          fadeOut(OPEN_END - 0.1, 0.1);
        },
      );
    },
    { scope: rootRef },
  );

  // The posts sit just outside the opening and the lintel just inside it, so
  // the corners meet without a gap. Physical left and right on purpose: the
  // doorway is symmetric.
  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden opacity-0"
    >
      <div data-door-left className="absolute inset-0 origin-bottom">
        <div className="absolute top-(--door-top) right-[calc(100%-var(--door-side))] bottom-0 w-0.5 origin-bottom bg-gold-400" />
      </div>
      <div data-door-lintel className="absolute inset-0">
        <div className="absolute top-(--door-top) right-(--door-side) left-(--door-side) h-0.5 origin-left bg-gold-400" />
      </div>
      <div data-door-right className="absolute inset-0 origin-bottom">
        <div className="absolute top-(--door-top) bottom-0 left-[calc(100%-var(--door-side))] w-0.5 origin-top bg-gold-400" />
      </div>
    </div>
  );
}
