"use client";

import { useRef } from "react";
import { gsap } from "@/lib/motion/gsap";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";
import { Container } from "@/components/layout/Container";
import { LineReveal } from "@/components/motion/LineReveal";

interface BandProps {
  id: string;
  labelledBy: string;
  index: number;
  headlineLines: readonly string[];
  body: string;
  /** Highlights only — one line per business area. */
  lines?: readonly string[];
  /** News only — published articles rendered as `data-band-item` cards. */
  items?: readonly BandItem[];
}

/** One editorial card in a band (a published news article, by then). */
export interface BandItem {
  id: string;
  title: string;
  /** Locale-formatted publish date. */
  date: string;
  excerpt: string;
}

/**
 * Append a `.from()` tween only when the selector matched nodes — GSAP
 * logs a console warning ("GSAP target … not found") for every empty
 * target list, and `NewsBand` has no `[data-band-item]` nodes while the
 * news API is empty.
 */
function fromIfPresent(
  timeline: gsap.core.Timeline,
  targets: NodeListOf<Element>,
  vars: gsap.TweenVars,
  position?: gsap.Position,
) {
  if (targets.length > 0) {
    timeline.from(targets, vars, position);
  }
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
function EditorialBand({
  id,
  labelledBy,
  index,
  headlineLines,
  body,
  lines,
  items,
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
          { autoAlpha: 0, y: 10, duration: 0.6 },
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
          { autoAlpha: 0, y: 16, duration: 0.8 },
          0.3,
        );
        fromIfPresent(
          tl,
          root.querySelectorAll("[data-band-item]"),
          { autoAlpha: 0, y: 18, duration: 0.7, stagger: 0.06 },
          0.4,
        );
      });
    },
    { scope: rootRef },
  );

  const hasItems = Boolean(items && items.length > 0);

  return (
    <section
      id={id}
      ref={rootRef}
      aria-labelledby={labelledBy}
      className="relative scroll-mt-20 border-t border-white/10 bg-ink-950 py-16 md:py-20"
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

        <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-6">
            <LineReveal
              as="h2"
              id={labelledBy}
              lines={headlineLines}
              className="font-display text-[clamp(1.7rem,3.4vw,2.75rem)] leading-[1.08] font-light tracking-display text-paper rtl:leading-[1.3]"
            />
          </div>

          <div className="lg:col-span-5 lg:col-start-8">
            {/* Placeholder copy only while there is nothing published to
                show — the reserved-space wording would read as a bug next
                to real articles. */}
            {!hasItems && (
              <p
                data-band-body
                className="text-sm leading-relaxed text-paper/60 md:text-[0.95rem]"
              >
                {body}
              </p>
            )}
          </div>
        </div>

        {hasItems && (
          <ul className="mt-10 grid gap-px border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {items?.map((item) => (
              <li
                key={item.id}
                data-band-item
                className="bg-ink-950 p-5 md:p-6"
              >
                <p className="text-[0.68rem] tracking-[0.18em] text-gold-400 uppercase tabular-nums rtl:tracking-normal">
                  {item.date}
                </p>
                <h3 className="mt-3 font-display text-lg leading-snug text-paper">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-paper/60">
                  {item.excerpt}
                </p>
              </li>
            ))}
          </ul>
        )}

        {lines && lines.length > 0 && (
          <ul className="mt-10 grid gap-px border border-white/10 bg-white/10 sm:grid-cols-3">
            {lines.map((line) => (
              <li
                key={line}
                data-band-item
                className="bg-ink-950 p-5 text-sm leading-relaxed text-paper/70 md:p-6"
              >
                {line}
              </li>
            ))}
          </ul>
        )}
      </Container>
    </section>
  );
}

export function HighlightsBand(props: Omit<BandProps, "index">) {
  return <EditorialBand {...props} index={5} />;
}

export function NewsBand(props: Omit<BandProps, "index" | "lines">) {
  return <EditorialBand {...props} index={6} />;
}

interface ContactClosingProps {
  id: string;
  labelledBy: string;
  headlineLines: readonly string[];
  body: string;
  note: string;
}

/**
 * Cinematic closing — the contact section as a full-bleed dark finale.
 *
 * A gold light pool (the hero's geometry, direction-aware via
 * `--hero-glow-x`) sits behind oversized type, so the page ends where it
 * began: in gold light on ink. No form and no channel is invented — the
 * note states plainly that contact details will be published here.
 */
export function ContactClosing({
  id,
  labelledBy,
  headlineLines,
  body,
  note,
}: ContactClosingProps) {
  const rootRef = useRef<HTMLElement>(null);

  useScopedGsap(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({
          defaults: { ease: "expo.out" },
          scrollTrigger: { trigger: root, start: "top 72%", once: true },
        });
        fromIfPresent(
          tl,
          root.querySelectorAll("[data-line]"),
          { yPercent: 118, duration: 1.05, stagger: 0.1 },
        );
        fromIfPresent(
          tl,
          root.querySelectorAll("[data-contact-body]"),
          { autoAlpha: 0, y: 18, duration: 0.9 },
          0.3,
        );
        fromIfPresent(
          tl,
          root.querySelectorAll("[data-contact-note]"),
          { autoAlpha: 0, y: 14, duration: 0.8 },
          0.45,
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
      className="relative scroll-mt-20 overflow-hidden bg-ink-950 py-28 md:py-40"
    >
      {/* Gold light pool — same geometry as the hero, so the finale echoes
          the opening frame. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(120% 90% at var(--hero-glow-x, 18%) 100%, rgba(216, 165, 49, 0.20) 0%, rgba(216, 165, 49, 0.06) 34%, transparent 62%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(125% 100% at 50% 55%, transparent 42%, rgba(0, 0, 0, 0.6) 100%)",
        }}
      />

      <Container className="relative">
        <LineReveal
          as="h2"
          id={labelledBy}
          lines={headlineLines}
          className="max-w-4xl font-display text-[clamp(2.4rem,6vw,5rem)] leading-[1.02] font-light tracking-display text-paper rtl:leading-[1.28]"
        />

        <p
          data-contact-body
          className="mt-8 max-w-xl text-[1.05rem] leading-relaxed text-paper/75 md:text-lg"
        >
          {body}
        </p>
        <p
          data-contact-note
          className="mt-5 max-w-md text-sm leading-relaxed text-paper/50"
        >
          {note}
        </p>
      </Container>
    </section>
  );
}
