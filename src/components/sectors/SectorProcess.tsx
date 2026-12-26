"use client";

import { useRef } from "react";
import { gsap } from "@/lib/motion/gsap";
import { EASE, MEDIA, SCRUB } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";

interface Step {
  title: string;
  text: string;
}

/**
 * How the work runs, along one road: down the page on phones, across it on
 * desktop. As the page scrolls the road turns gold and lights each stop it
 * passes. Every text is readable from the start.
 */
export function SectorProcess({ steps }: { steps: readonly Step[] }) {
  const rootRef = useRef<HTMLOListElement>(null);

  useScopedGsap(
    () => {
      const root = rootRef.current;
      if (!root) return;
      gsap.matchMedia().add({ any: MEDIA.any, wide: "(min-width: 64rem)" }, (context) => {
        if (!context.conditions?.any) return;
        const wide = Boolean(context.conditions.wide);
        const axis = wide ? "scaleX" : "scaleY";
        const timeline = gsap.timeline({
          defaults: { ease: EASE.scrub },
          scrollTrigger: {
            trigger: root,
            start: wide ? "top 80%" : "top 70%",
            end: wide ? "top 25%" : "bottom 60%",
            scrub: SCRUB,
          },
        });
        for (const stop of root.querySelectorAll("[data-stop]")) {
          timeline.fromTo(
            stop.querySelector("[data-lit]"),
            { scale: 0 },
            { scale: 1, duration: 0.3 },
          );
          const road = stop.querySelector("[data-road]");
          if (road) timeline.fromTo(road, { [axis]: 0 }, { [axis]: 1, duration: 1 });
        }
      });
    },
    { scope: rootRef, dependencies: [steps.length], revertOnUpdate: true },
  );

  return (
    <ol
      ref={rootRef}
      className="mt-14 grid gap-12 md:mt-20 lg:auto-cols-fr lg:grid-flow-col lg:gap-8"
    >
      {steps.map((step, index) => (
        <li key={step.title} data-stop className="relative max-lg:ps-16 lg:pt-20">
          {index < steps.length - 1 && (
            <span
              aria-hidden="true"
              className="absolute start-5 top-11 -bottom-12 w-px bg-line lg:start-11 lg:-end-8 lg:top-5 lg:bottom-auto lg:h-px lg:w-auto"
            >
              <span
                data-road
                className="absolute -inset-x-px inset-y-0 origin-top bg-gold-400 lg:inset-x-0 lg:-inset-y-px lg:origin-left lg:rtl:origin-right"
              />
            </span>
          )}
          <span
            aria-hidden="true"
            className="absolute start-0 top-0 grid size-10 place-items-center rounded-full border border-gold-400 text-small font-semibold tabular-nums"
          >
            <span className="text-gold-400">{index + 1}</span>
            <span
              data-lit
              className="absolute inset-0 grid place-items-center rounded-full bg-gold-400 text-ink-950"
            >
              {index + 1}
            </span>
          </span>
          <h3 className="font-display text-h3 text-balance">{step.title}</h3>
          <p className="mt-3 max-w-[30rem] text-body text-pretty text-muted">{step.text}</p>
        </li>
      ))}
    </ol>
  );
}
