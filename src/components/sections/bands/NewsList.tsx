"use client";

import { useRef } from "react";
import { fromIfPresent } from "@/lib/motion/fromIfPresent";
import { gsap, ScrollTrigger } from "@/lib/motion/gsap";
import { DURATION, EASE, MEDIA } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";
import { cn } from "@/lib/utils/cn";
import type { BandItem } from "./EditorialBand";

interface NewsListProps {
  items: readonly BandItem[];
  className?: string;
}

/** Seconds between rows that enter the screen together. */
const ROW_STAGGER = 0.08;

const EMPTY_ROWS = [0, 1, 2];

/** Drawn from the inline start. */
function Hairline() {
  return (
    <span
      aria-hidden="true"
      data-news-rule
      className="absolute inset-x-0 top-0 h-px origin-left bg-white/15 rtl:origin-right"
    />
  );
}

/**
 * News as full-width editorial rows. With no items it draws three empty rows,
 * because the band already shows the placeholder copy.
 *
 * Rows are not links, since there are no article pages yet: hover only helps
 * the eye follow a row.
 *
 * The server HTML is the finished state; GSAP sets the hidden start, so
 * without JavaScript or with reduced motion everything is simply there. GSAP
 * and the CSS hover styles never touch the same element.
 */
export function NewsList({ items, className }: NewsListProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useScopedGsap(
    () => {
      const root = rootRef.current;
      if (!root) return;

      gsap.matchMedia().add(MEDIA.any, (context) => {
        const rows = gsap.utils.toArray<HTMLElement>("[data-news-row]", root);
        const reveals = new Map<Element, gsap.core.Timeline>();
        let alive = true;

        rows.forEach((row) => {
          const tl = gsap.timeline({
            paused: true,
            defaults: { ease: EASE.out, duration: DURATION.reveal },
          });
          fromIfPresent(tl, row.querySelectorAll("[data-news-rule]"), {
            scaleX: 0,
          });
          fromIfPresent(
            tl,
            row.querySelectorAll("[data-news-dot]"),
            { scale: 0, duration: DURATION.slow },
            0,
          );
          // Past 100% so the title also clears the mask's bottom padding.
          fromIfPresent(
            tl,
            row.querySelectorAll("[data-news-title]"),
            { yPercent: 120 },
            0.1,
          );
          // Opacity only, not visibility: screen readers can always read it.
          fromIfPresent(
            tl,
            row.querySelectorAll("[data-news-fade]"),
            { opacity: 0, y: 12, duration: DURATION.slow },
            0.25,
          );
          reveals.set(row, tl);
        });

        // Each row waits for its own entry, so a long list on a phone does not
        // finish off screen. Rows that arrive together are staggered.
        ScrollTrigger.batch(rows, {
          start: "top 88%",
          once: true,
          onEnter: (entered) => {
            // Batches arrive a frame late, possibly after clean-up.
            if (!alive) return;
            // Added to the context so clean-up also cancels waiting rows.
            context.add(() => {
              entered.forEach((row, index) => {
                gsap.delayedCall(index * ROW_STAGGER, () => {
                  reveals.get(row)?.play();
                });
              });
            });
          },
        });

        return () => {
          alive = false;
        };
      });
    },
    { scope: rootRef },
  );

  if (items.length === 0) {
    return (
      <div ref={rootRef} aria-hidden="true" className={className}>
        {EMPTY_ROWS.map((row) => (
          <div key={row} data-news-row className="relative h-14 md:h-20">
            <Hairline />
            {row === 0 && (
              <span
                data-news-dot
                className="absolute start-0 -top-0.5 size-[5px] rounded-full bg-gold-400"
              />
            )}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div ref={rootRef} className={className}>
      <ul className="group/list">
        {items.map((item) => (
          <li
            key={item.id}
            data-news-row
            className={cn(
              "group/row relative transition-opacity duration-300 ease-out-expo",
              "motion-safe:group-hover/list:not-hover:opacity-70",
            )}
          >
            <Hairline />
            <div
              className={cn(
                "grid gap-3 py-7 md:grid-cols-[9rem_minmax(0,1fr)] md:items-baseline md:gap-x-8 md:py-9",
                "lg:grid-cols-[10rem_minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-x-12",
                "transition-[translate] duration-700 ease-out-expo",
                "motion-safe:group-hover/row:translate-x-2 motion-safe:rtl:group-hover/row:-translate-x-2",
              )}
            >
              <p
                data-news-fade
                className="text-xs tracking-[0.18em] text-gold-400 uppercase tabular-nums rtl:tracking-normal"
              >
                {item.date}
              </p>

              <h3 className="min-w-0 font-display text-[clamp(1.4rem,2.6vw,2.4rem)] leading-[1.15] font-light tracking-display wrap-break-word text-paper rtl:leading-[1.5]">
                {/* As in `LineReveal`: padding gives descenders and Arabic
                    dots room inside the mask, the margin takes it back. */}
                <span className="-mt-[0.1em] -mb-[0.2em] block overflow-hidden pt-[0.1em] pb-[0.2em]">
                  <span data-news-title className="block">
                    {/* The underline is a background on inline text, so it
                        follows every line of a title that wraps. */}
                    <span
                      className={cn(
                        "bg-linear-to-r from-gold-400 to-gold-400 box-decoration-clone bg-no-repeat",
                        "bg-[length:0%_1px] bg-[position:0%_96%] rtl:bg-[position:100%_96%]",
                        "transition-[background-size] duration-700 ease-out-expo",
                        "motion-safe:group-hover/row:bg-[length:100%_1px]",
                      )}
                    >
                      {item.title}
                    </span>
                  </span>
                </span>
              </h3>

              {item.excerpt && (
                <p
                  data-news-fade
                  className="min-w-0 text-sm leading-relaxed wrap-break-word text-paper/60 md:col-start-2 lg:col-start-3"
                >
                  {item.excerpt}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
