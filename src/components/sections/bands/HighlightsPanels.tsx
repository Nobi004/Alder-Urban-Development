"use client";

import { useRef, type CSSProperties } from "react";
import Image from "next/image";
import { gsap } from "@/lib/motion/gsap";
import { DURATION, EASE, MEDIA } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";

export interface HighlightsPanel {
  id: string;
  title: string;
  text: string;
  image: string;
}

export interface HighlightsPanelsProps {
  panels: readonly HighlightsPanel[];
  className?: string;
}

/** Seconds between one panel and the next. */
const STAGGER = 0.12;

/**
 * The posters are 16:9 and cropped to tall panels, so the picture is drawn
 * wider than its panel. These are the drawn widths, not the panel widths.
 */
const IMAGE_SIZES =
  "(min-width: 640px) clamp(36rem, 107vh, 64rem), max(100vw, 32rem)";

/** Dark leaf covering half a panel. The server renders it already open. */
const LEAF =
  "pointer-events-none absolute inset-y-0 w-[calc(50%+1px)] transform-[scaleX(0)] bg-ink-950";

/**
 * Tall image panels, one per business area. They open like shutters on entry,
 * and on desktop the hovered panel grows while the others narrow.
 */
export function HighlightsPanels({ panels, className }: HighlightsPanelsProps) {
  const rootRef = useRef<HTMLUListElement>(null);

  useScopedGsap(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const items = gsap.utils.toArray<HTMLElement>("[data-panel]", root);
      const [first] = items;
      if (!first) return;

      const mm = gsap.matchMedia();

      mm.add(MEDIA.tabletUp, () => {
        const tl = gsap.timeline({
          defaults: { ease: EASE.out, duration: DURATION.reveal },
          scrollTrigger: { trigger: root, start: "top 75%", once: true },
        });

        // DOM order is reading order, so Arabic staggers from the right.
        items.forEach((item, index) => {
          const q = gsap.utils.selector(item);
          const at = index * STAGGER;

          // Leaves rather than a clip-path: a fully clipped image counts as
          // off screen, so the browser would only load it mid-opening.
          tl.fromTo(q("[data-panel-leaf]"), { scaleX: 1 }, { scaleX: 0 }, at)
            .fromTo(
              q("[data-panel-media]"),
              { scale: 1.15 },
              { scale: 1, duration: DURATION.reveal * 1.5 },
              at,
            )
            .fromTo(
              q("[data-panel-copy]"),
              { opacity: 0, y: 20 },
              { opacity: 1, y: 0, stagger: 0.08 },
              at + DURATION.base,
            );
        });
      });

      mm.add(MEDIA.phone, () => {
        // Stacked panels each wait until they are reached. Between 640 and
        // 767px they sit in one row, so they share a trigger and stagger.
        const inOneRow = items.every(
          (item) => item.offsetTop === first.offsetTop,
        );
        const groups = inOneRow ? [items] : items.map((item) => [item]);

        groups.forEach((group) => {
          gsap.fromTo(
            group,
            { opacity: 0, y: 24 },
            {
              opacity: 1,
              y: 0,
              duration: DURATION.slow,
              ease: EASE.out,
              stagger: STAGGER,
              scrollTrigger: { trigger: group[0], start: "top 88%", once: true },
            },
          );
        });
      });
    },
    { scope: rootRef },
  );

  if (panels.length === 0) return null;

  return (
    <ul
      ref={rootRef}
      style={{ "--panels": panels.length } as CSSProperties}
      className={`@container flex flex-col gap-2 sm:flex-row ${className ?? ""}`}
    >
      {panels.map((panel) => (
        // `min-h`, not `h`: enlarged text makes the panel taller, never cut off.
        // Animating flex-grow moves layout, but only this row and only on hover.
        <li
          key={panel.id}
          data-panel
          className="group relative flex min-h-[17rem] flex-col justify-end overflow-hidden bg-ink-900 ease-out-expo sm:min-h-[clamp(20rem,60vh,36rem)] sm:min-w-0 sm:grow sm:basis-0 lg:motion-safe:transition-[flex-grow] lg:motion-safe:duration-(--duration-slow) lg:motion-safe:hover:grow-[1.5]"
        >
          {/* GSAP scales this wrapper and hover scales the image inside, so
              the two never write to the same element. */}
          <div data-panel-media aria-hidden="true" className="absolute inset-0">
            <Image
              src={panel.image}
              alt=""
              fill
              sizes={IMAGE_SIZES}
              className="object-cover ease-out-expo lg:motion-safe:transition-[scale] lg:motion-safe:duration-(--duration-slow) lg:motion-safe:group-hover:scale-105"
            />
          </div>

          {/* The shade is at least 74% black behind all the text, which keeps
              it above 4.5:1 even on a white picture. It fades out only in the
              6rem of top padding, however long the text is. */}
          <div className="relative bg-linear-[to_top,--alpha(var(--color-ink-950)/90%),--alpha(var(--color-ink-950)/74%)_calc(100%-6rem),transparent] px-5 pt-24 pb-5 sm:px-4 lg:px-6 lg:pb-6">
            {/* As wide as a narrowed panel allows (row / (panels + 0.5), less
                padding and gap), so hovering never re-wraps the text. */}
            <div className="max-w-[22rem] lg:max-w-[min(22rem,calc(100cqi/(var(--panels)+0.5)-3.5rem))]">
              <h3
                data-panel-copy
                className="font-display text-[clamp(1.6rem,2.6vw,2.5rem)] leading-[1.1] font-light tracking-display text-paper rtl:leading-[1.4]"
              >
                {panel.title}
              </h3>
              <p
                data-panel-copy
                // Room for two lines, so a shorter text keeps the titles level.
                className="mt-2 min-h-[2lh] text-sm leading-relaxed text-paper/80"
              >
                {panel.text}
              </p>
            </div>
          </div>

          {/* The pair is symmetrical, so physical sides suit both directions.
              They overlap by a pixel to hide the seam while closed. */}
          <span
            data-panel-leaf
            aria-hidden="true"
            className={`${LEAF} left-0 origin-left`}
          />
          <span
            data-panel-leaf
            aria-hidden="true"
            className={`${LEAF} right-0 origin-right`}
          />
        </li>
      ))}
    </ul>
  );
}
