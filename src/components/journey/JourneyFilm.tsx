"use client";

import { useRef } from "react";
import Image from "next/image";
import { Container } from "@/components/layout/Container";
import { Clip } from "@/components/media/Clip";
import { MotionPause } from "@/components/media/MotionPause";
import { loadClip } from "@/lib/motion/clip";
import { gsap, ScrollTrigger } from "@/lib/motion/gsap";
import { EASE, MEDIA, SCRUB } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";
import { cn } from "@/lib/utils/cn";

export interface JourneyShot {
  /** Where we are, e.g. "Loading". */
  name: string;
  lines: string[];
  text: string;
}

interface JourneyFilmProps {
  /** Anchor id. Also the start of the heading's id. */
  id: string;
  title: string;
  /** The film is long to scroll through, so there is a way past it. */
  skip: { label: string; href: string };
  shots: readonly JourneyShot[];
}

/**
 * The footage, in the order of the captions. `focus` is what a narrow screen
 * keeps in view; the phone versions in `scripts/build-footage.mjs` match it.
 */
const FOOTAGE = [
  { name: "harvest", focus: "40%" },
  { name: "storage", focus: "66%" },
  { name: "loading", focus: "50%" },
  { name: "road", focus: "45%" },
  { name: "fuel", focus: "33%" },
  { name: "hotel", focus: "55%" },
] as const;

/** Film progress a caption takes to come or go. */
const FADE = 0.016;
/** Film progress one shot takes to cover the one before it. */
const WIPE = 0.06;
/** Milliseconds on one shot before loading: menu jumps pass by faster. */
const SETTLE = 200;

/**
 * A film of real footage, moved on by scroll: from the tree to the hotel, by
 * way of a warehouse, a truck and a fuel station. Each shot plays in real time
 * while it is on screen; scrolling wipes the next one over it.
 *
 * A shot loads just before it is needed, over its still. With reduced motion or
 * without JavaScript the section is a normal block of stills and text.
 */
export function JourneyFilm({ id, title, skip, shots }: JourneyFilmProps) {
  const rootRef = useRef<HTMLElement>(null);

  useScopedGsap(
    () => {
      const root = rootRef.current;
      if (!root) return;

      gsap.matchMedia().add(MEDIA.any, () => {
        const layers = gsap.utils.toArray<HTMLElement>("[data-film-shot]", root);
        const film = playFilm(root, layers);
        const range = { trigger: root, start: "top top", end: "bottom bottom" };
        const follow = ({ progress }: { progress: number }) => film.seek(progress);
        film.seek(ScrollTrigger.create({ ...range, onUpdate: follow, onRefresh: follow }).progress);

        const timeline = gsap.timeline({
          defaults: { ease: EASE.scrub, duration: FADE },
          scrollTrigger: { ...range, scrub: SCRUB },
        });
        gsap.utils.toArray<HTMLElement>("[data-caption]", root).forEach((caption, index) => {
          if (index > 0) {
            const at = index / layers.length + WIPE / 4;
            timeline.fromTo(caption, { opacity: 0, y: 40 }, { opacity: 1, y: 0 }, at);
          }
          if (index < layers.length - 1) {
            timeline.fromTo(
              caption,
              { opacity: 1, y: 0 },
              { opacity: 0, y: -40, immediateRender: false },
              (index + 1) / layers.length - WIPE / 2 - FADE,
            );
          }
        });
        layers.slice(1).forEach((layer, index) => {
          const at = (index + 1) / layers.length - WIPE / 2;
          timeline
            .fromTo(
              layer,
              { clipPath: "inset(100% 0% 0% 0%)" },
              { clipPath: "inset(0% 0% 0% 0%)", duration: WIPE },
              at,
            )
            .fromTo(layer.firstElementChild, { scale: 1.18 }, { scale: 1, duration: WIPE }, at)
            .fromTo(
              layers[index],
              { yPercent: 0 },
              { yPercent: -12, duration: WIPE, immediateRender: false },
              at,
            );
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
      data-tone="dark"
      aria-labelledby={`${id}-title`}
      className="relative bg-ink-950 text-paper film:h-[700svh]"
    >
      <h2 id={`${id}-title`} className="sr-only">
        {title}
      </h2>

      <div className="film:sticky film:top-0 film:h-svh film:overflow-hidden">
        <div className="absolute inset-0 hidden film:block" aria-hidden="true">
          {FOOTAGE.map(({ name, focus }, index) => (
            <div
              key={name}
              data-film-shot
              className={cn(
                "absolute inset-0 overflow-hidden",
                // Out of sight until the timeline takes over.
                index > 0 && "[clip-path:inset(100%_0_0_0)]",
              )}
            >
              <div className="absolute inset-0">
                <Image
                  src={`/media/footage/film-${name}.jpg`}
                  alt=""
                  fill
                  sizes="100vw"
                  className="object-cover"
                  style={{ objectPosition: `${focus} 50%` }}
                />
                <Clip
                  src={`/media/footage/film-${name}.mp4`}
                  phoneSrc={`/media/footage/film-${name}-phone.mp4`}
                  loop
                />
              </div>
            </div>
          ))}
          {/* Lens falloff and the shade behind the captions. */}
          <div className="absolute inset-0 bg-[radial-gradient(120%_100%_at_50%_45%,transparent_55%,rgb(0_0_0/0.55)_100%)]" />
          <div className="absolute inset-y-0 start-0 w-3/4 bg-linear-to-r from-ink-950/80 via-ink-950/40 to-transparent max-md:hidden rtl:bg-linear-to-l" />
          <div className="absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t from-ink-950/90 via-ink-950/50 to-transparent" />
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
                  "film:absolute film:bottom-[13svh] film:max-w-[min(48rem,100%)]",
                  index > 0 && "film:opacity-0",
                )}
              >
                <div className="relative mb-8 aspect-video overflow-hidden film:hidden">
                  <Image
                    src={`/media/footage/film-${FOOTAGE[index].name}.jpg`}
                    alt=""
                    fill
                    sizes="(min-width: 80rem) 72rem, 100vw"
                    className="object-cover"
                  />
                </div>
                <p className="mb-3 text-small font-semibold text-gold-400">
                  {shot.name}
                </p>
                <p className="font-display text-h1 font-normal tracking-display">
                  {shot.lines.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </p>
                <p className="mt-5 text-lead text-paper/85">
                  {shot.text}
                </p>
              </li>
            ))}
          </ol>

          <div className="absolute end-6 bottom-[calc(5svh+1.5rem)] hidden sm:end-10 lg:end-16 film:flex film:items-center film:gap-5">
            <a
              href={skip.href}
              className="py-2 text-small text-paper/85 underline decoration-paper/40 underline-offset-4 transition-colors duration-fast hover:text-gold-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-400"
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

/** Loads the shots around the current one, and plays only what is on screen. */
function playFilm(root: HTMLElement, layers: readonly HTMLElement[]) {
  const videos = layers.map((layer) => layer.querySelector("video") as HTMLVideoElement);
  let settling = 0;
  let settled = false;
  /** The shot the scroll is on, or -1 when the film is away. */
  let current = -1;
  let visible = false;
  let stopped = false;
  let progress = 0;

  const update = () => {
    const position = progress * videos.length;
    // The scrubbed wipe runs a little behind the scroll, hence the margin.
    const margin = WIPE * videos.length;
    const shot = visible ? Math.floor(position) : -1;
    if (shot !== current) {
      current = shot;
      settled = false;
      clearTimeout(settling);
      if (visible) {
        settling = window.setTimeout(() => {
          settled = true;
          update();
        }, SETTLE);
      }
    }
    videos.forEach((video, index) => {
      const near = position > index - 1 && position < index + 2;
      const onScreen =
        visible && !stopped && position >= index - margin && position <= index + 1 + margin;
      // `MotionPause` leaves idle footage alone when the film goes on.
      video.toggleAttribute("data-idle", !onScreen);
      if (!onScreen) video.pause();
      if (!settled || stopped || !near) return;
      loadClip(video)
        .then(() => {
          // The page was left while the shot loaded.
          if (stopped) return undefined;
          video.style.opacity = "1";
          if (video.hasAttribute("data-idle") || root.hasAttribute("data-motion-paused")) return undefined;
          return video.paused ? video.play() : undefined;
        })
        // It cannot load or play: the still shows.
        .catch(() => undefined);
    });
  };

  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      update();
    },
    { rootMargin: "50% 0px" },
  );
  observer.observe(root);

  return {
    seek(value: number) {
      progress = value;
      update();
    },
    stop() {
      stopped = true;
      clearTimeout(settling);
      observer.disconnect();
      videos.forEach((video) => video.pause());
    },
  };
}
