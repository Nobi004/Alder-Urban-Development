"use client";

import { useRef, type ReactNode } from "react";
import { gsap } from "@/lib/motion/gsap";
import { fromIfPresent } from "@/lib/motion/fromIfPresent";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";
import { Container } from "@/components/layout/Container";
import { LineReveal } from "@/components/motion/LineReveal";

export interface BandProps {
  id: string;
  labelledBy: string;
  index: number;
  headlineLines: readonly string[];
  /** Omit it when the content below speaks for itself. */
  body?: string;
  /** The band's own content; it animates itself. */
  children?: ReactNode;
}

/** One published news article. */
export interface BandItem {
  id: string;
  title: string;
  /** Locale-formatted publish date. */
  date: string;
  excerpt: string;
}

/**
 * Shared shell for the two slim editorial bands (highlights, news).
 *
 * Dark by design: after the three video scenes the page must not jump back
 * to paper — the bands extend the cinematic field and keep `#news` exactly
 * where the navigation has always pointed. Motion is one short one-shot
 * reveal on entry (same choreography family as `IntroScene`), guarded by
 * the reduced-motion matchMedia so nothing is hidden when it never runs.
 */
export function EditorialBand({
  id,
  labelledBy,
  index,
  headlineLines,
  body,
  children,
}: BandProps) {
  const rootRef = useRef<HTMLElement>(null);

  useScopedGsap(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({
          defaults: { ease: "expo.out" },
          scrollTrigger: { trigger: root, start: "top 78%", once: true },
        });
        fromIfPresent(tl, root.querySelectorAll("[data-band-rule]"), {
          scaleX: 0,
          duration: 1,
        });
        fromIfPresent(
          tl,
          root.querySelectorAll("[data-band-index]"),
          { opacity: 0, y: 10, duration: 0.6 },
          0.05,
        );
        fromIfPresent(
          tl,
          root.querySelectorAll("[data-line]"),
          { yPercent: 118, duration: 0.9, stagger: 0.08 },
          0.15,
        );
        fromIfPresent(
          tl,
          root.querySelectorAll("[data-band-body]"),
          { opacity: 0, y: 16, duration: 0.8 },
          0.3,
        );
      });
    },
    { scope: rootRef },
  );

  return (
    <section
      id={id}
      ref={rootRef}
      aria-labelledby={labelledBy}
      className="relative border-t border-white/10 bg-ink-950 py-16 md:py-20"
    >
      <Container>
        <div className="flex items-center gap-6">
          <span
            data-band-index
            className="font-display text-sm font-medium tracking-[0.3em] text-gold-400"
          >
            {String(index).padStart(2, "0")}
          </span>
          <span
            aria-hidden="true"
            data-band-rule
            className="h-px flex-1 origin-left bg-white/15 rtl:origin-right"
          />
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-6">
            <LineReveal
              as="h2"
              id={labelledBy}
              lines={headlineLines}
              className="font-display text-[clamp(min(1.7rem,13vw),3.4vw,2.75rem)] leading-[1.08] font-light tracking-display text-paper rtl:leading-[1.3]"
            />
          </div>

          <div className="lg:col-span-5 lg:col-start-8">
            {body && (
              <p
                data-band-body
                className="text-sm leading-relaxed text-paper/60 md:text-[0.95rem]"
              >
                {body}
              </p>
            )}
          </div>
        </div>

        {children}
      </Container>
    </section>
  );
}
