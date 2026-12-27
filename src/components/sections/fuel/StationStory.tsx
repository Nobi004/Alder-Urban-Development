"use client";

import Image from "next/image";
import { useRef, type ReactNode } from "react";
import { Clip } from "@/components/media/Clip";
import { loadClip, playClip, stopClip } from "@/lib/motion/clip";
import { gsap, ScrollTrigger } from "@/lib/motion/gsap";
import { DURATION, EASE, MEDIA, SCRUB } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";
import { cn } from "@/lib/utils/cn";

interface Service {
  id: string;
  label: string;
  blurb: string;
}

interface StationStoryProps {
  /** Describes the picture shown while the introduction is read. */
  alt: string;
  intro: ReactNode;
  title?: string;
  services: readonly Service[];
  notesTitle?: string;
  notes: readonly { id: string; text: string }[];
}

/**
 * Filmed shots (`scripts/build-footage.mjs`). Each plays once, in up to five
 * seconds, and holds its last frame, which is also its still.
 */
const OPENING = "arrive";
const SHOTS = ["fuel", "shop", "care"] as const;
const shotFor = (index: number) => SHOTS[index % SHOTS.length];

/**
 * The picture stays on screen while the text scrolls: below the text's own
 * column on wide screens, above it on narrow ones. Only on a tall enough
 * screen, with motion allowed and JavaScript on.
 */
const STICKY =
  "[@media_screen_and_(min-height:40em)_and_(prefers-reduced-motion:no-preference)_and_(scripting:enabled)]:sticky";
const TALL_STEP =
  "[@media_screen_and_(min-height:40em)_and_(prefers-reduced-motion:no-preference)_and_(scripting:enabled)]:min-h-[34svh] " +
  "lg:[@media_screen_and_(min-height:40em)_and_(prefers-reduced-motion:no-preference)_and_(scripting:enabled)]:min-h-[52svh]";

/** Fuel stations as a short film: one shot for each service as it is read. */
export function StationStory({
  alt,
  intro,
  title,
  services,
  notesTitle,
  notes,
}: StationStoryProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const shots = [OPENING, ...services.map((_, index) => shotFor(index))];

  useScopedGsap(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const rtl = getComputedStyle(root).direction === "rtl";

      gsap.matchMedia().add(MEDIA.any, () => {
        const layers = gsap.utils.toArray<HTMLElement>("[data-shot]", root);
        const steps = gsap.utils.toArray<HTMLElement>("[data-step]", root);
        const videos = layers.map((layer) => layer.querySelector("video"));
        let current = -1;
        let depth = layers.length;

        const show = (index: number) => {
          if (index === current) return;
          const first = current === -1;
          const forward = index > current;
          current = index;
          const layer = layers[index];

          videos.forEach((video, other) => {
            if (other !== index) stopClip(video);
          });
          void playClip(videos[index]);

          layer.style.zIndex = String(++depth);
          if (first) return;
          // Wipes in from below when reading on, from above when going back.
          gsap.fromTo(
            layer,
            { clipPath: forward ? "inset(100% 0% 0% 0%)" : "inset(0% 0% 100% 0%)" },
            {
              clipPath: "inset(0% 0% 0% 0%)",
              duration: DURATION.reveal,
              ease: EASE.out,
              overwrite: true,
            },
          );
          gsap.fromTo(
            layer.firstElementChild,
            { scale: 1.12 },
            { scale: 1, duration: DURATION.reveal * 1.5, ease: EASE.out, overwrite: true },
          );
        };

        ScrollTrigger.create({
          trigger: root,
          start: "top bottom+=100%",
          once: true,
          onEnter: () => videos.forEach((video) => void loadClip(video).catch(() => undefined)),
        });

        // The opening shot waits until the picture itself is in view.
        ScrollTrigger.create({
          trigger: layers[0].parentElement,
          start: "top 60%",
          onEnter: () => show(0),
        });

        steps.forEach((step, index) => {
          ScrollTrigger.create({
            trigger: step,
            // Beside the picture the text is read higher up than below it.
            start: () => (window.innerWidth >= 1024 ? "top 56%" : "top 74%"),
            onEnter: () => show(index + 1),
            onLeaveBack: () => show(index),
          });

          // The line above each service fills while it is being read.
          gsap.fromTo(
            step.querySelector("[data-step-line]"),
            { scaleX: 0 },
            {
              scaleX: 1,
              ease: EASE.scrub,
              scrollTrigger: { trigger: step, start: "top 75%", end: "top 25%", scrub: SCRUB },
            },
          );
          gsap.from(step.querySelectorAll("[data-step-text]"), {
            x: rtl ? -56 : 56,
            duration: DURATION.reveal,
            ease: EASE.out,
            stagger: 0.08,
            scrollTrigger: { trigger: step, start: "top 80%", once: true },
          });
        });

        // Hidden when there are none to show.
        const notesBlock = root.querySelector("[data-notes]");
        if (notesBlock) {
          gsap.from("[data-note-tick]", {
            scaleX: 0,
            duration: DURATION.slow,
            ease: EASE.out,
            stagger: 0.15,
            scrollTrigger: { trigger: notesBlock, start: "top 85%", once: true },
          });
        }

        // Next.js keeps the previous page mounted but hidden after navigation.
        return () => videos.forEach(stopClip);
      });
    },
    { scope: rootRef, dependencies: [services.length], revertOnUpdate: true },
  );

  return (
    <div ref={rootRef} className="lg:grid lg:grid-cols-12 lg:gap-16">
      <div
        className={cn(
          "top-0 z-10 -mx-6 h-[44svh] min-h-64 overflow-hidden bg-ink-900 sm:-mx-10 lg:mx-0",
          // Reaches the edge of the screen on the outer side.
          "lg:top-0 lg:col-span-7 lg:ms-[calc(-4rem_-_max(0px,(100vw_-_80rem)/2))] lg:h-svh lg:self-start",
          STICKY,
        )}
      >
        {shots.map((shot, index) => (
          <div
            key={`${shot}-${index}`}
            data-shot
            className="absolute inset-0 overflow-hidden"
            style={{ zIndex: shots.length - index }}
          >
            <div className="absolute inset-0">
              <Image
                src={`/media/footage/station-${shot}.jpg`}
                alt={index === 0 ? alt : ""}
                fill
                sizes="(min-width: 64rem) 60vw, 100vw"
                className="object-cover"
              />
              <Clip src={`/media/footage/station-${shot}.mp4`} />
            </div>
          </div>
        ))}
      </div>

      <div className="pt-12 lg:col-span-5 lg:pt-[22svh] lg:pb-[12svh]">
        <div className="lg:min-h-[50svh]">{intro}</div>
        {title && services.length > 0 && (
          <div className="mt-14">
            <h3 className="text-small font-semibold text-accent">{title}</h3>
            <ul className="mt-5">
              {services.map((service) => (
                <li
                  key={service.id}
                  data-step
                  data-sector-row
                  className={cn("relative overflow-clip border-t border-line py-8", TALL_STEP)}
                >
                  <span
                    data-step-line
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-0.5 origin-left bg-gold-500 rtl:origin-right"
                  />
                  <p
                    data-step-text
                    className="font-display text-h2 tracking-display wrap-break-word text-balance"
                  >
                    {service.label}
                  </p>
                  <p data-step-text className="mt-4 max-w-[34rem] text-lead text-pretty text-muted">
                    {service.blurb}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}
        {notesTitle && notes.length > 0 && (
          <div data-notes className="border-t border-line pt-8">
            <h3 className="text-small font-semibold text-accent">{notesTitle}</h3>
            <ul className="mt-5 grid gap-4">
              {notes.map((note) => (
                <li key={note.id} className="flex items-center gap-4 text-body">
                  <span
                    data-note-tick
                    aria-hidden="true"
                    className="h-0.5 w-8 shrink-0 origin-left bg-gold-500 rtl:origin-right"
                  />
                  {note.text}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
