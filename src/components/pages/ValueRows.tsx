"use client";

import { useRef } from "react";
import { gsap } from "@/lib/motion/gsap";
import { EASE, MEDIA, SCRUB } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";

interface Row {
  title: string;
  text: string;
}

/** Pixels a title travels while its line is drawn. Less than the page margin. */
const TRAVEL = 20;

/** Large words with a line each. The line turns gold as its row scrolls in. */
export function ValueRows({ rows }: { rows: readonly Row[] }) {
  const rootRef = useRef<HTMLUListElement>(null);

  useScopedGsap(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const from = getComputedStyle(root).direction === "rtl" ? -TRAVEL : TRAVEL;

      gsap.matchMedia().add(MEDIA.any, () => {
        for (const row of root.querySelectorAll("[data-row]")) {
          gsap
            .timeline({
              defaults: { ease: EASE.scrub, duration: 1 },
              scrollTrigger: { trigger: row, start: "top 95%", end: "top 55%", scrub: SCRUB },
            })
            .fromTo(row.querySelector("[data-rule]"), { scaleX: 0 }, { scaleX: 1 }, 0)
            .fromTo(row.querySelector("[data-word]"), { x: from }, { x: 0 }, 0);
        }
      });
    },
    { scope: rootRef, dependencies: [rows.length], revertOnUpdate: true },
  );

  return (
    <ul ref={rootRef} className="mt-14 md:mt-20">
      {rows.map(({ title, text }) => (
        <li
          key={title}
          data-row
          className="relative grid gap-3 border-t border-line py-8 md:grid-cols-12 md:items-baseline md:gap-8 md:py-10"
        >
          <span
            data-rule
            aria-hidden="true"
            className="absolute inset-x-0 -top-px h-px origin-left bg-gold-500 rtl:origin-right"
          />
          <h3 data-word className="font-display text-h2 tracking-display md:col-span-5">
            {title}
          </h3>
          <p className="max-w-[34rem] text-lead text-pretty text-muted md:col-span-7">{text}</p>
        </li>
      ))}
    </ul>
  );
}
