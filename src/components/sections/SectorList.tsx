"use client";

import { useId, useRef } from "react";
import { Container } from "@/components/layout/Container";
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
    <div ref={rootRef} className="pb-20 md:pb-28">
      <Container>
        <p id={titleId} className="tracking-label text-xs font-medium text-gold-400">
          {title}
        </p>
        <ul aria-labelledby={titleId} className="mt-8 border-b border-white/10">
          {items.map((item) => (
            <li
              key={item.id}
              className="relative grid gap-3 overflow-clip border-t border-white/10 py-9 lg:grid-cols-12 lg:items-baseline lg:gap-14"
            >
              <span
                data-row-light
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 start-0 w-1/2 bg-linear-to-r from-transparent via-gold-400/25 to-transparent opacity-0"
              />
              <p className="relative font-display wrap-break-word text-[clamp(min(2.2rem,12vw),4vw,3.6rem)] leading-[1.05] font-light tracking-display text-balance text-paper rtl:leading-[1.35] lg:col-span-7">
                {item.label}
              </p>
              <p className="relative max-w-xl text-lg leading-relaxed text-paper/75 rtl:leading-[1.9] lg:col-span-5">
                {item.blurb}
              </p>
            </li>
          ))}
        </ul>
      </Container>
    </div>
  );
}
