"use client";

import { useRef } from "react";
import Image from "next/image";
import { Clip } from "@/components/media/Clip";
import { loadClip, playClip, stopClip } from "@/lib/motion/clip";
import { gsap, ScrollTrigger } from "@/lib/motion/gsap";
import { DURATION, EASE, MEDIA, SCRUB } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";
import { cn } from "@/lib/utils/cn";

export interface SectorService {
  id: string;
  title: string;
  text: string;
  details: readonly string[];
  picture?: string;
  pictureAlt: string;
  /** Plays once and ends on `picture`. */
  clip?: string;
  phoneClip?: string;
}

/**
 * What the sector offers, one large picture each, on alternating sides. A
 * picture opens from the page's edge as it scrolls in, and its shot plays once.
 * The gold lines beside the details are drawn; the text never hides.
 */
export function SectorServices({ services }: { services: readonly SectorService[] }) {
  const rootRef = useRef<HTMLUListElement>(null);

  useScopedGsap(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const rtl = getComputedStyle(root).direction === "rtl";

      gsap.matchMedia().add({ any: MEDIA.any, wide: MEDIA.tabletUp }, (context) => {
        const wide = Boolean(context.conditions?.wide);
        const videos: HTMLVideoElement[] = [];

        gsap.utils.toArray<HTMLElement>("[data-service]", root).forEach((row, index) => {
          const frame = row.querySelector<HTMLElement>("[data-frame]");
          if (frame) {
            // The side the picture is on, so it opens towards the text.
            const fromLeft = (index % 2 === 0) !== rtl;
            const closed = !wide
              ? "inset(35% 0% 0% 0%)"
              : fromLeft
                ? "inset(0% 70% 0% 0%)"
                : "inset(0% 0% 0% 70%)";
            gsap
              .timeline({
                defaults: { ease: "power1.out", duration: 1 },
                scrollTrigger: { trigger: frame, start: "top 98%", end: "top 40%", scrub: SCRUB },
              })
              .fromTo(frame, { clipPath: closed }, { clipPath: "inset(0% 0% 0% 0%)" }, 0)
              .fromTo(frame.querySelector("[data-view]"), { scale: 1.3 }, { scale: 1 }, 0);

            const video = frame.querySelector("video");
            if (video) {
              videos.push(video);
              ScrollTrigger.create({
                trigger: frame,
                start: "top bottom+=80%",
                once: true,
                onEnter: () => void loadClip(video).catch(() => undefined),
              });
              ScrollTrigger.create({
                trigger: frame,
                start: "top 65%",
                end: "bottom top",
                onEnter: () => void playClip(video),
                onLeave: () => stopClip(video),
              });
            }
          }

          gsap.from(row.querySelectorAll("[data-rule]"), {
            scaleX: 0,
            duration: DURATION.reveal,
            ease: EASE.out,
            stagger: 0.12,
            scrollTrigger: { trigger: row.querySelector("[data-details]"), start: "top 85%", once: true },
          });
        });

        return () => videos.forEach(stopClip);
      });
    },
    { scope: rootRef, dependencies: [services.length], revertOnUpdate: true },
  );

  return (
    <ul ref={rootRef} className="mt-14 grid gap-16 md:mt-20 md:gap-28">
      {services.map((service, index) => (
        <li
          key={service.id}
          data-service
          className="grid gap-8 md:grid-cols-12 md:items-center md:gap-10 lg:gap-16"
        >
          {service.picture && (
            <div
              data-frame
              className={cn(
                "relative aspect-4/3 overflow-hidden bg-ink-900 md:col-span-7",
                index % 2 === 1 && "md:order-last",
              )}
            >
              <div data-view className="absolute inset-0">
                <Image
                  src={service.picture}
                  alt={service.pictureAlt}
                  fill
                  sizes="(min-width: 80rem) 42rem, (min-width: 48rem) 58vw, 100vw"
                  className="object-cover"
                />
                {service.clip && <Clip src={service.clip} phoneSrc={service.phoneClip} />}
              </div>
            </div>
          )}
          <div className={service.picture ? "md:col-span-5" : "md:col-span-8"}>
            <h3 className="font-display text-h2 font-normal tracking-display text-balance wrap-break-word">
              {service.title}
            </h3>
            <p className="mt-4 max-w-[32rem] text-body text-pretty text-muted">{service.text}</p>
            {service.details.length > 0 && (
              <ul data-details className="mt-7">
                {service.details.map((detail) => (
                  <li key={detail} className="relative border-t border-line py-3.5 text-small font-medium">
                    <span
                      data-rule
                      aria-hidden="true"
                      className="absolute start-0 -top-px h-0.5 w-10 origin-left bg-gold-500 rtl:origin-right"
                    />
                    {detail}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
