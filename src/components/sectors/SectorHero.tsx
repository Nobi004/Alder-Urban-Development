"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import { getImageProps } from "next/image";
import { Container } from "@/components/layout/Container";
import { Clip } from "@/components/media/Clip";
import { MotionPause } from "@/components/media/MotionPause";
import { SplitReveal } from "@/components/motion/SplitReveal";
import type { SectorOpening } from "@/lib/config/site";
import { loadClip, playClip, stopClip } from "@/lib/motion/clip";
import { gsap, ScrollTrigger } from "@/lib/motion/gsap";
import { EASE, MEDIA, SCRUB } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";
import { cn } from "@/lib/utils/cn";

interface SectorHeroProps {
  id: string;
  title: string;
  statement: string;
  opening: SectorOpening;
  breadcrumb: ReactNode;
  actions?: ReactNode;
  /** Leaves more of the page below in view. */
  short?: boolean;
}

/** Start time of one piece of supporting copy; read by `.motion-fade`. */
const delay = (seconds: number) => ({ "--motion-delay": `${seconds}s` }) as CSSProperties;

/**
 * Opens a sector or company page: its footage under its name. Shutters part at first paint
 * (CSS), and the picture sinks and darkens as the page leaves it.
 */
export function SectorHero({
  id,
  title,
  statement,
  opening,
  breadcrumb,
  actions,
  short = false,
}: SectorHeroProps) {
  const rootRef = useRef<HTMLElement>(null);
  const { wide, phone, loop } = opening;

  useScopedGsap(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const video = root.querySelector("video");

      gsap.matchMedia().add(MEDIA.any, () => {
        let alive = true;
        const play = () =>
          void loadClip(video)
            .then(() => {
              if (!alive || !video || video.hasAttribute("data-idle")) return;
              // Paused by the visitor while it was still loading. It shows its first
              // frame, so it is there when `MotionPause` plays it.
              if (root.hasAttribute("data-motion-paused")) video.style.opacity = "1";
              else playClip(video);
            })
            .catch(() => undefined);
        const rest = () => {
          video?.setAttribute("data-idle", "");
          stopClip(video);
        };
        const wake = () => {
          video?.removeAttribute("data-idle");
          play();
        };
        ScrollTrigger.create({
          trigger: root,
          start: "top bottom",
          end: "bottom top",
          onEnter: wake,
          onEnterBack: wake,
          onLeave: rest,
        });

        gsap
          .timeline({
            defaults: { ease: EASE.scrub, duration: 1 },
            scrollTrigger: { trigger: root, start: "top top", end: "bottom top", scrub: SCRUB },
          })
          .fromTo("[data-hero-view]", { yPercent: 0, scale: 1 }, { yPercent: 18, scale: 1.12 }, 0)
          .fromTo("[data-hero-dim]", { opacity: 0 }, { opacity: 0.7 }, 0);

        return () => {
          alive = false;
          rest();
        };
      });
    },
    { scope: rootRef },
  );

  const shared = { alt: "", sizes: "100vw" };
  const { props: phoneProps } = getImageProps({ ...shared, src: phone.poster, width: 648, height: 1080 });
  const { props } = getImageProps({
    ...shared,
    src: wide.poster,
    width: 1920,
    height: 1080,
    loading: "eager",
    fetchPriority: "high",
  });
  const shutter = "motion-shutter pointer-events-none absolute inset-x-0 bg-ink-950";

  return (
    <section
      ref={rootRef}
      data-tone="dark"
      aria-labelledby={id}
      className={cn(
        "relative isolate flex flex-col justify-end overflow-clip bg-ink-950 text-paper",
        short ? "min-h-[72svh]" : "min-h-[92svh]",
      )}
    >
      <div data-hero-view className="absolute inset-0">
        <picture>
          <source media="(max-width: 767px)" srcSet={phoneProps.srcSet} sizes="100vw" />
          <img {...props} alt="" className="absolute inset-0 size-full object-cover" />
        </picture>
        <Clip src={wide.clip} phoneSrc={phone.clip} loop={loop} />
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-28 bg-linear-to-b from-ink-950/85 via-ink-950/65 via-45% to-transparent md:h-44"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-t from-ink-950 via-ink-950/55 via-45% to-transparent to-85% max-md:via-ink-950/75 max-md:via-50%"
      />
      <div data-hero-dim aria-hidden="true" className="absolute inset-0 bg-ink-950 opacity-0" />

      <div aria-hidden="true" className={`${shutter} top-0 bottom-[calc(50%+2px)] -translate-y-full`} />
      <div aria-hidden="true" className={`${shutter} top-[calc(50%+2px)] bottom-0 translate-y-full`} />
      <div
        aria-hidden="true"
        className="motion-horizon pointer-events-none absolute inset-x-0 top-1/2 h-px bg-gold-400 opacity-0"
      />

      <Container className="relative pt-32 pb-10 md:pb-16">
        <div style={delay(0.2)} className="motion-fade">
          {breadcrumb}
        </div>
        <SplitReveal
          as="h1"
          by="char"
          id={id}
          lines={[title]}
          className="mt-4 font-display text-h1 font-normal tracking-display"
        />
        <div className="mt-6 flex flex-wrap items-end justify-between gap-x-12 gap-y-8 md:mt-8">
          <p style={delay(0.35)} className="motion-fade max-w-[36rem] text-lead text-pretty text-paper/90">
            {statement}
          </p>
          <div style={delay(0.45)} className="motion-fade flex flex-wrap items-center gap-3">
            {actions}
            {loop && <MotionPause rootRef={rootRef} />}
          </div>
        </div>
      </Container>
    </section>
  );
}
