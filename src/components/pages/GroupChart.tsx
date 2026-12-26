"use client";

import { useRef } from "react";
import { Link } from "@/i18n/navigation";
import { gsap } from "@/lib/motion/gsap";
import { EASE, MEDIA, SCRUB } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";

interface GroupChartProps {
  name: string;
  businesses: readonly { label: string; href: string }[];
  /** What the group runs once for everyone. Left out when there is nothing. */
  shared?: { title: string; items: readonly string[] };
}

const LINE = "block bg-gold-400";

/**
 * How the group is put together: the group, its three businesses and what they
 * share. The gold lines between them are drawn on scroll, from the top down.
 */
export function GroupChart({ name, businesses, shared }: GroupChartProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useScopedGsap(
    () => {
      const root = rootRef.current;
      if (!root) return;
      gsap.matchMedia().add(MEDIA.any, () => {
        const timeline = gsap.timeline({
          defaults: { ease: EASE.scrub, duration: 1 },
          scrollTrigger: { trigger: root, start: "top 80%", end: "bottom 75%", scrub: SCRUB },
        });
        for (const step of ["trunk", "beam", "drop", "join"]) {
          const lines = root.querySelectorAll(`[data-draw="${step}"]`);
          const axis = step === "beam" ? "scaleX" : "scaleY";
          if (lines.length > 0) timeline.fromTo(lines, { [axis]: 0 }, { [axis]: 1 });
        }
      });
    },
    { scope: rootRef },
  );

  return (
    <div ref={rootRef} className="mt-14 md:mt-20">
      <p className="mx-auto w-fit border border-gold-400 px-8 py-5 text-center font-display text-h3">
        {name}
      </p>
      <span data-draw="trunk" aria-hidden="true" className={`${LINE} mx-auto h-10 w-px origin-top`} />
      {/* From the middle of the first business to the middle of the last. */}
      <span
        data-draw="beam"
        aria-hidden="true"
        className={`${LINE} mx-auto h-px w-2/3 max-md:hidden`}
      />
      <ul className="grid md:grid-cols-3">
        {businesses.map(({ label, href }) => (
          <li key={href} className="flex flex-col items-center md:px-3">
            <span
              data-draw="drop"
              aria-hidden="true"
              className={`${LINE} h-10 w-px origin-top max-md:h-6`}
            />
            <Link
              href={href}
              className="flex w-full flex-1 items-center justify-center border border-line bg-fg/5 px-5 py-8 text-center font-display text-h3 text-balance transition-colors duration-base hover:border-gold-400 hover:text-gold-400 md:py-12"
            >
              {label}
            </Link>
            {shared && (
              <span
                data-draw="join"
                aria-hidden="true"
                className={`${LINE} h-10 w-px origin-top max-md:hidden`}
              />
            )}
          </li>
        ))}
      </ul>
      {shared && (
        <>
          <span
            data-draw="join"
            aria-hidden="true"
            className={`${LINE} mx-auto h-6 w-px origin-top md:hidden`}
          />
          <div className="border border-line px-6 py-7 text-center md:mx-3">
            <h3 className="text-small font-semibold text-accent">{shared.title}</h3>
            <ul className="mt-4 flex flex-wrap justify-center gap-x-8 gap-y-2 text-body">
              {shared.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
