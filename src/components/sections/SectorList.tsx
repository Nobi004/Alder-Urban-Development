"use client";

import { useId, useRef } from "react";
import { gsap } from "@/lib/motion/gsap";
import { EASE, MEDIA, SCRUB } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";

interface SectorListProps {
  title: string;
  items: readonly { id: string; label: string; blurb: string }[];
}

/**
 * What a sector offers, one row each. A bar of light crosses a row as it
 * scrolls in, like headlights in the film. The text itself never hides.
 */
export function SectorList({ title, items }: SectorListProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useScopedGsap(
    () => {
      const root = rootRef.current;
      if (!root) return;
      // Light travels in reading direction.
      const direction = getComputedStyle(root).direction === "rtl" ? -1 : 1;

      gsap.matchMedia().add(MEDIA.any, () => {
        gsap.utils.toArray<HTMLElement>("[data-row-light]", root).forEach((light) => {
          const row = light.parentElement;
          if (!row) return;
          // Outside the row at both ends, so it can stay switched on.
          gsap.set(light, { opacity: 1 });
          gsap.fromTo(
            light,
            { x: () => -direction * light.offsetWidth },
            {
              x: () => direction * row.offsetWidth,
              ease: EASE.scrub,
              scrollTrigger: {
                trigger: row,
                start: "top 85%",
                end: "top 40%",
                scrub: SCRUB,
                invalidateOnRefresh: true,
              },
            },
          );
        });
      });
    },
    { scope: rootRef, dependencies: [items.length], revertOnUpdate: true },
  );

  if (items.length === 0) return null;

  return (
    <div ref={rootRef}>
      <h3 id={titleId} className="text-small font-semibold text-accent">
        {title}
      </h3>
      <ul aria-labelledby={titleId} className="mt-5 border-b border-line">
        {items.map((item) => (
          <li
            key={item.id}
            data-sector-row
            className="relative grid gap-2 overflow-clip border-t border-line py-7 md:grid-cols-12 md:items-baseline md:gap-12 md:py-9"
          >
            <span
              data-row-light
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 start-0 w-1/2 bg-linear-to-r from-transparent via-gold-400/12 to-transparent opacity-0"
            />
            <p
              className="relative font-display text-h3 wrap-break-word text-balance md:col-span-6"
            >
              {item.label}
            </p>
            <p
              className="relative max-w-[34rem] text-body text-pretty text-muted md:col-span-6"
            >
              {item.blurb}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
