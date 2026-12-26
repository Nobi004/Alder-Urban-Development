"use client";

import Image from "next/image";
import { useId, useRef } from "react";
import { gsap } from "@/lib/motion/gsap";
import { EASE, MEDIA, SCRUB } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";

interface SectorListProps {
  title: string;
  items: readonly { id: string; label: string; blurb: string; picture: string }[];
}

/**
 * What a sector offers, one row each. As a row scrolls in, a gold line is drawn
 * above it, its name slides into place, its picture opens like a door and a bar
 * of light crosses it. The text itself never hides.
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
        gsap.utils.toArray<HTMLElement>("[data-sector-row]", root).forEach((row) => {
          gsap
            .timeline({
              defaults: { ease: EASE.scrub, duration: 1 },
              scrollTrigger: { trigger: row, start: "top 95%", end: "top 50%", scrub: SCRUB },
            })
            .fromTo(row.querySelector("[data-row-line]"), { scaleX: 0 }, { scaleX: 1 }, 0)
            .fromTo(row.querySelector("[data-row-label]"), { x: direction * 64 }, { x: 0 }, 0)
            .fromTo(
              row.querySelector("[data-row-picture]"),
              { clipPath: direction > 0 ? "inset(0% 100% 0% 0%)" : "inset(0% 0% 0% 100%)" },
              { clipPath: "inset(0% 0% 0% 0%)" },
              0,
            )
            .fromTo(row.querySelector("[data-row-picture] img"), { scale: 1.5 }, { scale: 1.05 }, 0);
        });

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
            className="relative grid grid-cols-[1fr_6.5rem] gap-x-5 gap-y-2 overflow-clip border-t border-line py-7 md:grid-cols-12 md:items-center md:gap-8 md:py-8 lg:gap-12"
          >
            <span
              data-row-light
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 start-0 w-1/2 bg-linear-to-r from-transparent via-gold-400/12 to-transparent opacity-0"
            />
            <span
              data-row-line
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-0.5 origin-left bg-gold-500 rtl:origin-right"
            />
            <p
              data-row-label
              className="relative min-w-0 self-end font-display text-h3 wrap-break-word text-balance md:col-span-5 md:self-auto"
            >
              {item.label}
            </p>
            <div
              data-row-picture
              className="relative col-start-2 row-span-2 row-start-1 aspect-4/5 self-center overflow-hidden bg-ink-900 md:col-span-3 md:col-start-auto md:row-span-1 md:row-start-auto md:aspect-4/3"
            >
              <Image
                src={item.picture}
                alt=""
                fill
                sizes="(min-width: 80rem) 17rem, (min-width: 48rem) 24vw, 6.5rem"
                className="object-cover"
              />
            </div>
            <p
              className="relative min-w-0 max-w-[34rem] text-body text-pretty text-muted md:col-span-4"
            >
              {item.blurb}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
