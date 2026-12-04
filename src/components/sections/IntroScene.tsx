"use client";

import { useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import { gsap } from "@/lib/motion/gsap";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";
import { Link } from "@/i18n/navigation";
import { Container } from "@/components/layout/Container";
import { Section } from "@/components/layout/Section";
import { LineReveal } from "@/components/motion/LineReveal";

export interface IntroSector {
  /** In-page anchor, without the `#`. */
  hash: string;
  /** Already-translated sector name. */
  label: string;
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
 * Composition: the section index and rule echo `SectionShell` so the page
 * keeps one rhythm; a two-column spread (logical grid, so it flips for RTL)
 * puts the statement on the inline start and the prose on the inline end;
 * and a three-cell hairline grid introduces the business areas as pure
 * typographic index — name and anchor, with no descriptive claim attached.
 *
 * Motion is a single one-shot reveal on entry. There is nothing to
 * "alternative" on mobile here: every effect is a short fade or a masked
 * line reveal with no parallax, no scale and no pinning, so the same
 * choreography is already the lightweight version at any viewport width.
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
            { autoAlpha: 0, y: 12, duration: 0.7 },
            0.05,
          )
          .from(
            q("[data-intro-label]"),
            { autoAlpha: 0, y: 14, duration: 0.7 },
            0.15,
          )
          .from(
            q("[data-line]"),
            { yPercent: 118, duration: 1, stagger: 0.09 },
            0.22,
          )
          .from(
            q("[data-intro-lead]"),
            { autoAlpha: 0, y: 22, duration: 0.9 },
            0.35,
          )
          .from(
            q("[data-intro-body]"),
            { autoAlpha: 0, y: 18, duration: 0.9 },
            0.5,
          )
          .from(
            q("[data-intro-index-label]"),
            { autoAlpha: 0, y: 12, duration: 0.7 },
            0.55,
          )
          .from(
            q("[data-intro-item]"),
            { autoAlpha: 0, y: 26, duration: 0.85, stagger: 0.07 },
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
        {/* Index + rule — the same rhythm every SectionShell uses. */}
        <div className="flex items-center gap-6">
          <span
            data-intro-index
            className="font-display text-sm font-medium tracking-[0.3em] text-brass-500"
          >
            01
          </span>
          <span
            aria-hidden="true"
            data-intro-rule
            className="h-px flex-1 origin-left bg-ink-100 rtl:origin-right"
          />
        </div>

        <div className="mt-12 grid gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-6">
            <p
              data-intro-label
              className="tracking-label text-[0.66rem] font-medium text-brass-600"
            >
              {label}
            </p>

            <LineReveal
              as="h2"
              id="intro-title"
              lines={headlineLines}
              className="mt-6 font-display text-[clamp(2rem,4.4vw,3.6rem)] leading-[1.06] font-light tracking-display text-ink-950 rtl:leading-[1.32]"
            />
          </div>

          <div className="lg:col-span-5 lg:col-start-8">
            <p
              data-intro-lead
              className="text-[1.05rem] leading-relaxed text-ink-700 md:text-lg"
            >
              {lead}
            </p>
            <p
              data-intro-body
              className="mt-5 text-sm leading-relaxed text-ink-500"
            >
              {body}
            </p>
          </div>
        </div>

        {/* Business areas — name + anchor only. */}
        <div className="mt-16 md:mt-24">
          <p
            data-intro-index-label
            className="tracking-label text-[0.62rem] font-medium text-ink-500"
          >
            {indexLabel}
          </p>

          <ul className="mt-5 grid gap-px border border-ink-100 bg-ink-100 sm:grid-cols-3">
            {sectors.map((sector, index) => (
              <li key={sector.hash} data-intro-item className="bg-paper-dim">
                <Link
                  href={{ pathname: "/", hash: sector.hash }}
                  className="group flex h-full flex-col justify-between gap-12 p-6 transition-colors duration-base ease-out-expo hover:bg-paper md:p-8"
                >
                  <span className="flex items-center justify-between">
                    <span className="text-[0.62rem] font-semibold tracking-[0.2em] text-ink-300 transition-colors duration-fast group-hover:text-brass-600">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="size-4 text-ink-300 transition-all duration-base ease-out-expo group-hover:-translate-y-0.5 group-hover:text-brass-600"
                    />
                  </span>

                  <span className="font-display text-[clamp(1.3rem,2vw,1.85rem)] leading-tight text-ink-900 transition-colors duration-base ease-out-expo group-hover:text-brass-600">
                    {sector.label}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </Section>
  );
}
