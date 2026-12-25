"use client";

import type { RefObject } from "react";
import { gsap, ScrollTrigger } from "@/lib/motion/gsap";
import { EASE, MEDIA, SCRUB } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";

/**
 * How far each headline line drifts. Lines moving toward the inline start only
 * have the page gutter to use before the screen edge cuts them off, so they
 * travel a share of it; the middle line has the whole width to move into.
 */
const GUTTER_SHARE = [0.5, 0, 0.95];
const MIDDLE_LINE_DRIFT = 0.14;

/**
 * Hero exit: the full-screen picture closes into a rounded window while the
 * headline words drift apart. Scrubbed, reversible and not pinned.
 */
export function useHeroExit(rootRef: RefObject<HTMLElement | null>): void {
  useScopedGsap(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const q = gsap.utils.selector(root);

      gsap
        .matchMedia()
        .add({ full: MEDIA.tabletUp, light: MEDIA.phone }, (context) => {
          const depth = context.conditions?.full ? 1 : 0.4;
          const inlineEnd = getComputedStyle(root).direction === "rtl" ? -1 : 1;
          const content = root.querySelector<HTMLElement>("[data-hero-content]");
          const gutter = () =>
            content ? parseFloat(getComputedStyle(content).paddingInlineStart) : 0;
          let alive = true;

          // `fromTo` throughout: a refresh halfway down the hero must not
          // record a half-finished state as the start.
          gsap
            .timeline({
              defaults: { ease: EASE.scrub, duration: 1 },
              scrollTrigger: {
                trigger: root,
                start: "top top",
                end: "bottom top",
                scrub: SCRUB,
                invalidateOnRefresh: true,
              },
            })
            .fromTo(
              q("[data-hero-frame]"),
              { clipPath: "inset(0% 0% 0% 0% round 0px)" },
              {
                clipPath: `inset(${9 * depth}% ${7 * depth}% ${9 * depth}% ${7 * depth}% round ${28 * depth}px)`,
              },
              0,
            )
            .fromTo(
              q("[data-hero-media]"),
              { scale: 1 },
              { scale: 1 + 0.12 * depth },
              0,
            )
            // Moves the line masks, not the text inside them, which the CSS
            // entrance owns.
            .fromTo(
              q("[data-line-wrap]"),
              { x: 0 },
              {
                x: (index: number) =>
                  inlineEnd *
                  depth *
                  (index === 1
                    ? MIDDLE_LINE_DRIFT * root.offsetWidth
                    : -(GUTTER_SHARE[index] ?? 0) * gutter()),
              },
              0,
            );

          // Starts once the hero's bottom edge is on screen, so on a short
          // screen (a phone on its side) this copy can be read before it goes.
          gsap.fromTo(
            q("[data-hero-meta], [data-hero-indicator-wrap]"),
            { opacity: 1 },
            {
              opacity: 0,
              ease: EASE.scrub,
              scrollTrigger: {
                trigger: root,
                start: "bottom bottom",
                end: () => `+=${window.innerHeight * 0.3}`,
                scrub: SCRUB,
                invalidateOnRefresh: true,
              },
            },
          );

          // The web font can change the hero's height, so measure again once
          // it has loaded, but never after unmount.
          void document.fonts.ready.then(() => {
            if (alive) ScrollTrigger.refresh();
          });

          return () => {
            alive = false;
          };
        });
    },
    { scope: rootRef },
  );
}
