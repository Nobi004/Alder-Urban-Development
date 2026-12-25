"use client";

import { useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import { gsap } from "@/lib/motion/gsap";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";
import { Link } from "@/i18n/navigation";
import { Container } from "@/components/layout/Container";
import { Section } from "@/components/layout/Section";
import { LineReveal } from "@/components/motion/LineReveal";
import { SectorPreview } from "./introduction/SectorPreview";
import { StatementFill } from "./introduction/StatementFill";

export interface IntroSector {
  /** In-page anchor, without the `#`. */
  hash: string;
  /** Already-translated sector name. */
  label: string;
  /** Shown beside the cursor while the sector is hovered or focused. */
  image: string;
}

interface IntroSceneProps {
  label: string;
  headlineLines: readonly string[];
  lead: string;
  body: string;
  indexLabel: string;
  sectors: readonly IntroSector[];
}

/**
 * Corporate introduction — an editorial spread, not a marketing block.
 *
 * Composition: the section index and rule echo the sector scenes so the page
 * keeps one rhythm; a two-column spread (logical grid, so it flips for RTL)
 * puts the headline on the inline start and the prose on the inline end; the
 * statement lights up word by word across the full width; and a three-cell
 * hairline grid introduces the business areas as pure typographic index — name
 * and anchor, with no descriptive claim attached.
 *
 * The rest is a single one-shot reveal on entry: short fades and masked lines,
 * light enough to be the same at every width.
 */
export function IntroScene({
  label,
  headlineLines,
  lead,
  body,
  indexLabel,
  sectors,
}: IntroSceneProps) {
  const rootRef = useRef<HTMLElement>(null);

  useScopedGsap(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const q = <T extends Element = Element>(selector: string): T[] =>
        Array.from(root.querySelectorAll<T>(selector));

      const mm = gsap.matchMedia();

      // Reduced motion never matches, so nothing is hidden and nothing runs.
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap
          .timeline({
            defaults: { ease: "expo.out" },
            scrollTrigger: { trigger: root, start: "top 70%", once: true },
          })
          .from(q("[data-intro-rule]"), { scaleX: 0, duration: 1.1 }, 0)
          .from(
            q("[data-intro-index]"),
            { opacity: 0, y: 12, duration: 0.7 },
            0.05,
          )
          .from(
            q("[data-intro-label]"),
            { opacity: 0, y: 14, duration: 0.7 },
            0.15,
          )
          .from(
            q("[data-line]"),
            { yPercent: 118, duration: 1, stagger: 0.09 },
            0.22,
          )
          .from(
            q("[data-intro-body]"),
            { opacity: 0, y: 18, duration: 0.9 },
            0.5,
          )
          .from(
            q("[data-intro-index-label]"),
            { opacity: 0, y: 12, duration: 0.7 },
            0.55,
          )
          .from(
            q("[data-intro-item]"),
            // Not `autoAlpha`: its `visibility: hidden` would drop these links
            // from the tab order until the reveal has played.
            { opacity: 0, y: 26, duration: 0.85, stagger: 0.07 },
            0.65,
          );
      });
    },
    { scope: rootRef },
  );

  return (
    <Section
      ref={rootRef}
      id="intro"
      labelledBy="intro-title"
      className="bg-paper-dim"
    >
      <Container>
        {/* Index + rule — the same rhythm every section uses. */}
        <div className="flex items-center gap-6">
          <span
            data-intro-index
            className="font-display text-sm font-medium tracking-[0.3em] text-gold-600"
          >
            01
          </span>
          <span
            aria-hidden="true"
            data-intro-rule
            className="h-px flex-1 origin-left bg-ink-100 rtl:origin-right"
          />
        </div>

        <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-6">
            <p
              data-intro-label
              className="tracking-label text-[0.66rem] font-medium text-gold-600"
            >
              {label}
            </p>

            <LineReveal
              as="h2"
              id="intro-title"
              lines={headlineLines}
              className="mt-6 font-display text-[clamp(min(2rem,13vw),4.4vw,3.6rem)] leading-[1.06] font-light tracking-display text-ink-950 rtl:leading-[1.32]"
            />
          </div>

          <p
            data-intro-body
            className="self-end text-sm leading-relaxed text-ink-500 md:text-base lg:col-span-4 lg:col-start-9"
          >
            {body}
          </p>
        </div>

        <StatementFill
          text={lead}
          className="mt-16 max-w-[22em] font-display text-[clamp(1.6rem,3.6vw,3.25rem)] leading-[1.2] font-light text-ink-950 md:mt-28 rtl:leading-[1.55]"
        />

        {/* Business areas — name + anchor only. */}
        <div className="mt-16 md:mt-24">
          <p
            data-intro-index-label
            className="tracking-label text-[0.62rem] font-medium text-ink-500"
          >
            {indexLabel}
          </p>

          <div className="relative mt-5">
            <ul className="grid grid-cols-1 gap-px border border-ink-100 bg-ink-100 sm:grid-cols-3">
              {sectors.map((sector, index) => (
                <li key={sector.hash} data-intro-item className="bg-paper-dim">
                  <Link
                    href={{ pathname: "/", hash: sector.hash }}
                    className="group flex h-full flex-col justify-between gap-12 p-6 transition-colors duration-base ease-out-expo hover:bg-paper md:p-8"
                  >
                    <span className="flex items-center justify-between">
                      <span className="text-[0.62rem] font-semibold tracking-[0.2em] text-ink-500 transition-colors duration-fast group-hover:text-gold-600">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <ArrowUpRight
                        aria-hidden="true"
                        className="size-4 text-ink-300 rtl:-scale-x-100 transition-all duration-base ease-out-expo group-hover:-translate-y-0.5 group-hover:text-gold-600"
                      />
                    </span>

                    <span className="font-display wrap-break-word text-[clamp(1.3rem,2vw,1.85rem)] leading-tight text-ink-900 transition-colors duration-base ease-out-expo group-hover:text-gold-600">
                      {sector.label}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <SectorPreview images={sectors.map((sector) => sector.image)} />
          </div>
        </div>
      </Container>
    </Section>
  );
}
