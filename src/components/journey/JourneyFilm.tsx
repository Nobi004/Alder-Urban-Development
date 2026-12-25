"use client";

import { useRef } from "react";
import Image from "next/image";
import { Container } from "@/components/layout/Container";
import { MotionPause } from "@/components/media/MotionPause";
import { DemoLabel } from "@/components/ui/DemoLabel";
import { gsap, ScrollTrigger } from "@/lib/motion/gsap";
import { EASE, MEDIA, SCRUB } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";
import { cn } from "@/lib/utils/cn";
import type { Journey } from "./scene/createJourney";
import { CAPTIONS, STILL_CHANGES } from "./timeline";

export interface JourneyShot {
  /** Where we are, e.g. "Cold store". */
  name: string;
  lines: string[];
  text: string;
}

interface JourneyFilmProps {
  /** Anchor id. Also the start of the heading's id. */
  id: string;
  title: string;
  demoLabel: string;
  /** The film is long to scroll through, so there is a way past it. */
  skip: { label: string; href: string };
  shots: readonly JourneyShot[];
}

/** Film progress a caption takes to come or go. */
const FADE = 0.016;

/** One still per shot, in the order of the captions. */
const STILLS = ["harvest", "cold-store", "loading", "road", "fuel", "hotel"].map(
  (name) => `/media/journey-${name}.jpg`,
);

/** Milliseconds near the screen before loading: menu jumps pass by faster. */
const SETTLE = 200;

/** How quickly the film catches up with the scroll position, per second. */
const CATCH_UP = 4.5;

/**
 * A 3D film driven by scroll: one crate of oranges travels from the tree to a
 * hotel, by way of a cold store, a truck and a fuel station.
 *
 * Three.js and the scene load only when the section is near the screen. Until
 * then, and without WebGL, a still from the film shows instead. With reduced
 * motion or without JavaScript the section is a normal block of stills and text.
 */
export function JourneyFilm({ id, title, demoLabel, skip, shots }: JourneyFilmProps) {
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useScopedGsap(
    () => {
      const root = rootRef.current;
      const canvas = canvasRef.current;
      if (!root || !canvas) return;

      gsap.matchMedia().add(MEDIA.any, () => {
        const film = playFilm(root, canvas);
        const trigger = ScrollTrigger.create({
          trigger: root,
          start: "top top",
          end: "bottom bottom",
          onUpdate: ({ progress }) => film.seek(progress),
          onRefresh: ({ progress }) => film.seek(progress),
        });
        film.seek(trigger.progress);

        const timeline = gsap.timeline({
          defaults: { ease: EASE.scrub, duration: FADE },
          scrollTrigger: {
            trigger: root,
            start: "top top",
            end: "bottom bottom",
            scrub: SCRUB,
          },
        });
        gsap.utils.toArray<HTMLElement>("[data-caption]", root).forEach((caption, index) => {
          const { from, to } = CAPTIONS[index];
          if (from > 0) {
            timeline.fromTo(caption, { opacity: 0, y: 40 }, { opacity: 1, y: 0 }, from);
          }
          if (to < 1) {
            timeline.fromTo(
              caption,
              { opacity: 1, y: 0 },
              { opacity: 0, y: -40, immediateRender: false },
              to - FADE,
            );
          }
        });
        gsap.utils.toArray<HTMLElement>("[data-next-still]", root).forEach((still, index) => {
          timeline.fromTo(still, { opacity: 0 }, { opacity: 1 }, STILL_CHANGES[index]);
        });
        // Fixes the timeline's length at 1, so its times are film progress.
        timeline.set({}, {}, 1);

        return () => film.stop();
      });
    },
    { scope: rootRef },
  );

  return (
    <section
      id={id}
      ref={rootRef}
      aria-labelledby={`${id}-title`}
      className="group relative bg-ink-950 text-paper film:h-[1200svh]"
    >
      <h2 id={`${id}-title`} className="sr-only">
        {title}
      </h2>

      <div className="film:sticky film:top-0 film:h-svh film:overflow-hidden">
        <div className="absolute inset-0 hidden film:block" aria-hidden="true">
          <Image src={STILLS[0]} alt="" fill sizes="100vw" className="object-cover" />
          {/* Only where the film cannot run: `playFilm` sets `data-still`. */}
          {STILLS.slice(1).map((still) => (
            <div
              key={still}
              data-next-still
              className="absolute inset-0 hidden opacity-0 group-data-still:block"
            >
              <Image src={still} alt="" fill sizes="100vw" className="object-cover" />
            </div>
          ))}
          <canvas
            ref={canvasRef}
            className="absolute inset-0 size-full opacity-0 transition-opacity duration-[1200ms] data-ready:opacity-100"
          />
          {/* Lens falloff and the shade behind the captions. */}
          <div className="absolute inset-0 bg-[radial-gradient(120%_100%_at_50%_45%,transparent_50%,rgb(0_0_0/0.7)_100%)]" />
          <div className="absolute inset-y-0 start-0 w-3/5 bg-linear-to-r from-ink-950/65 to-transparent max-md:hidden rtl:bg-linear-to-l" />
          <div className="absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t from-ink-950/85 to-transparent" />
          <div className="film-grain absolute inset-0 opacity-[0.14] mix-blend-overlay" />
          {/* Widescreen bars. */}
          <div className="absolute inset-x-0 top-0 h-[5svh] bg-ink-950" />
          <div className="absolute inset-x-0 bottom-0 h-[5svh] bg-ink-950" />
        </div>

        <Container className="relative py-28 film:h-full film:py-0">
          <ol className="grid gap-16 film:block">
            {shots.map((shot, index) => (
              <li
                key={index}
                data-caption
                className={cn(
                  "film:absolute film:bottom-[13svh] film:max-w-[min(40rem,100%)]",
                  index > 0 && "film:opacity-0",
                )}
              >
                <div className="relative mb-8 aspect-video overflow-hidden film:hidden">
                  <Image
                    src={STILLS[index]}
                    alt=""
                    fill
                    sizes="(min-width: 80rem) 72rem, 100vw"
                    className="object-cover"
                  />
                </div>
                <p className="mb-4 text-xs font-medium tracking-label text-gold-400">
                  {shot.name}
                </p>
                <p className="font-display text-[clamp(min(2.4rem,11vw),5.4vw,5rem)] leading-none font-light tracking-display rtl:leading-[1.3]">
                  {shot.lines.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </p>
                <p className="mt-5 text-base leading-relaxed text-paper/80 md:text-lg">
                  {shot.text}
                </p>
              </li>
            ))}
          </ol>

          <div className="mt-12 film:absolute film:top-[calc(5svh+5.5rem)] film:mt-0">
            <DemoLabel text={demoLabel} />
          </div>
          <div className="absolute end-6 bottom-[calc(5svh+1.5rem)] hidden sm:end-10 lg:end-16 film:flex film:items-center film:gap-5">
            <a
              href={skip.href}
              className="py-2 text-sm text-paper/80 underline decoration-paper/40 underline-offset-4 transition-colors duration-fast hover:text-gold-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-400"
            >
              {skip.label}
            </a>
            <MotionPause rootRef={rootRef} />
          </div>
        </Container>
      </div>
    </section>
  );
}

/** Loads the film near the screen and draws it only while it is visible. */
function playFilm(root: HTMLElement, canvas: HTMLCanvasElement) {
  let journey: Journey | undefined;
  let stopped = false;
  let requested = false;
  let settling = 0;
  let visible = false;
  let frame = 0;
  let previous = 0;
  let target = 0;
  let progress = 0;

  const draw = (now: number) => {
    frame = 0;
    if (!journey || !visible || stopped) return;
    const elapsed = previous ? (now - previous) / 1000 : 0;
    previous = now;
    const delta = Math.min(elapsed, 0.1);
    progress += (target - progress) * (1 - Math.exp(-CATCH_UP * delta));
    const paused = root.hasAttribute("data-motion-paused");
    journey.render(progress, paused ? 0 : delta, elapsed);
    if (!root.hasAttribute("data-still")) canvas.toggleAttribute("data-ready", true);
    frame = requestAnimationFrame(draw);
  };
  const start = () => {
    if (frame || !journey || !visible) return;
    previous = 0;
    frame = requestAnimationFrame(draw);
  };

  const showStills = () => {
    canvas.removeAttribute("data-ready");
    root.toggleAttribute("data-still", true);
  };
  // The browser can take the graphics card away, for example when it is reset.
  canvas.addEventListener("webglcontextlost", showStills);

  const load = async () => {
    const { createJourney } = await import("./scene/createJourney");
    if (stopped) return;
    const made = await createJourney({
      canvas,
      light: !window.matchMedia(MEDIA.desktop).matches,
      logoUrl: "/brand/alder-logo.svg",
      captions: getComputedStyle(root).direction === "rtl" ? "right" : "left",
    });
    if (stopped) {
      made.dispose();
      return;
    }
    journey = made;
    progress = target;
    journey.resize(canvas.clientWidth, canvas.clientHeight);
    start();
  };

  const near = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio > 0;
      clearTimeout(settling);
      if (entry.isIntersecting && !requested) {
        settling = window.setTimeout(() => {
          requested = true;
          load().catch(showStills);
        }, SETTLE);
      }
      start();
    },
    { rootMargin: "50% 0px" },
  );
  near.observe(root);

  const resized = new ResizeObserver(() => {
    if (canvas.clientWidth > 0) journey?.resize(canvas.clientWidth, canvas.clientHeight);
  });
  resized.observe(canvas);

  return {
    seek(value: number) {
      target = value;
    },
    stop() {
      stopped = true;
      clearTimeout(settling);
      cancelAnimationFrame(frame);
      near.disconnect();
      resized.disconnect();
      canvas.removeEventListener("webglcontextlost", showStills);
      canvas.removeAttribute("data-ready");
      journey?.dispose();
    },
  };
}
