"use client";

import Image from "next/image";
import { useRef, type ReactNode } from "react";
import { Clip } from "@/components/media/Clip";
import { loadClip, playClip, stopClip } from "@/lib/motion/clip";
import { gsap, ScrollTrigger } from "@/lib/motion/gsap";
import { EASE, MEDIA, SCRUB } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";

/** How dark the lobby is before the visitor comes in. */
const NIGHT = 0.8;
/** Percent of its width the second headline line travels. The first goes less far. */
const LINE_TRAVEL = 12;

interface HotelArrivalProps {
  /** Describes the picture. */
  alt: string;
  /** The headline. */
  children: ReactNode;
}

/**
 * Arriving at the hotel. Two doors part while the page scrolls, the lights come
 * up, and the camera looks down from the chandelier to the flowers. The clip plays
 * once, in four seconds, and holds its last frame, which is also the still.
 */
export function HotelArrival({ alt, children }: HotelArrivalProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useScopedGsap(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const direction = getComputedStyle(root).direction === "rtl" ? -1 : 1;
      const video = root.querySelector("video");

      gsap.matchMedia().add(MEDIA.any, () => {
        // Open before a menu link brings the section to the top of the screen.
        gsap
          .timeline({
            defaults: { duration: 1, ease: "power1.inOut" },
            scrollTrigger: { trigger: root, start: "top 80%", end: "top 18%", scrub: SCRUB },
          })
          // Set here, so without motion or JavaScript there are no doors.
          .set("[data-door]", { opacity: 1 }, 0)
          .fromTo("[data-door=start]", { xPercent: 0 }, { xPercent: -101 * direction }, 0)
          .fromTo("[data-door=end]", { xPercent: 0 }, { xPercent: 101 * direction }, 0)
          .fromTo("[data-night]", { opacity: NIGHT }, { opacity: 0 }, 0)
          .fromTo("[data-view]", { scale: 1.3 }, { scale: 1 }, 0);

        // The lines slide into place as they appear, never past the page's edge.
        gsap.utils.toArray<HTMLElement>("[data-line-wrap]", root).forEach((line, index) => {
          gsap.fromTo(
            line,
            { xPercent: (index ? LINE_TRAVEL : LINE_TRAVEL / 3) * direction },
            {
              xPercent: 0,
              ease: EASE.scrub,
              scrollTrigger: {
                trigger: line,
                start: "top bottom",
                endTrigger: root,
                end: "top 14%",
                scrub: SCRUB,
              },
            },
          );
        });

        ScrollTrigger.create({
          trigger: root,
          start: "top bottom+=100%",
          once: true,
          onEnter: () => void loadClip(video).catch(() => undefined),
        });
        // Starts behind the doors, and again on each visit from above.
        ScrollTrigger.create({
          trigger: root,
          start: "top 62%",
          onEnter: () => void playClip(video),
        });
        return () => stopClip(video);
      });
    },
    { scope: rootRef },
  );

  const door = "absolute inset-y-0 w-[50.5%] bg-ink-950 opacity-0";
  return (
    <div ref={rootRef} className="relative flex min-h-[86svh] items-end overflow-clip bg-ink-950">
      <div data-view className="absolute inset-0">
        <Image
          src="/media/footage/hotel-arrive.jpg"
          alt={alt}
          fill
          sizes="100vw"
          className="object-cover"
        />
        <Clip
          src="/media/footage/hotel-arrive.mp4"
          phoneSrc="/media/footage/hotel-arrive-phone.mp4"
        />
      </div>
      <div data-night aria-hidden="true" className="absolute inset-0 bg-ink-950 opacity-0" />
      <div data-door="start" aria-hidden="true" className={`${door} start-0 border-e border-gold-500`} />
      <div data-door="end" aria-hidden="true" className={`${door} end-0 border-s border-gold-500`} />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-t from-ink-950 from-20% via-ink-950/30 via-45% to-transparent [@media(max-height:32em)]:via-ink-950/75"
      />
      {children}
    </div>
  );
}
