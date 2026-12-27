"use client";

import { useRef } from "react";
import { Clip } from "@/components/media/Clip";
import { Picture } from "@/components/ui/Picture";
import { Link } from "@/i18n/navigation";
import { loadClip, playClip, stopClip } from "@/lib/motion/clip";
import { gsap, ScrollTrigger } from "@/lib/motion/gsap";
import { DURATION, EASE, MEDIA, SCRUB } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";

interface SectorCard {
  id: string;
  href: string;
  label: string;
  picture: string;
  clip: string;
}

/** How far the outer cards lean while the three are still one stack. */
const LEAN = 7;

/**
 * The way into each sector. The cards start as one stack and are dealt out as
 * the page scrolls. Each picture moves once when it arrives, and again when
 * pointed at.
 */
export function SectorCards({ cards }: { cards: readonly SectorCard[] }) {
  const rootRef = useRef<HTMLUListElement>(null);

  useScopedGsap(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const items = gsap.utils.toArray<HTMLElement>("[data-sector-card]", root);
      const videos = items.map((item) => item.querySelector("video"));

      gsap.matchMedia().add(MEDIA.any, () => {
        const stops = items.map((item, index) => {
          const replay = () => {
            if (videos[index]?.paused) void playClip(videos[index]);
          };
          // Each on its own: on a phone they are far apart, and nothing is
          // fetched before the visitor scrolls.
          ScrollTrigger.create({
            trigger: item.parentElement,
            start: "top bottom+=50%",
            once: true,
            onEnter: () => void loadClip(videos[index]).catch(() => undefined),
          });
          ScrollTrigger.create({
            trigger: item.parentElement,
            start: "top 70%",
            onEnter: replay,
          });
          item.addEventListener("pointerenter", replay);
          item.addEventListener("focus", replay);
          return () => {
            item.removeEventListener("pointerenter", replay);
            item.removeEventListener("focus", replay);
            stopClip(videos[index]);
          };
        });
        return () => stops.forEach((stop) => stop());
      });

      gsap.matchMedia().add(MEDIA.tabletUp, () => {
        const middle = (items.length - 1) / 2;
        const slot = (item: HTMLElement) => item.parentElement as HTMLElement;
        // Measured, so it is right in Arabic too, where the row is mirrored.
        const toMiddle = (index: number) =>
          root.offsetWidth / 2 - (slot(items[index]).offsetLeft + slot(items[index]).offsetWidth / 2);

        items.forEach((item, index) => {
          // The middle card lies on top of the stack.
          gsap.set(slot(item), { zIndex: items.length - Math.abs(index - middle) });
          gsap.fromTo(
            item,
            {
              x: () => toMiddle(index),
              y: 90,
              rotation: () => -Math.sign(toMiddle(index)) * LEAN,
              scale: 0.9,
            },
            {
              x: 0,
              y: 0,
              rotation: 0,
              scale: 1,
              ease: EASE.scrub,
              scrollTrigger: {
                trigger: root,
                start: "top 98%",
                end: "top 48%",
                scrub: SCRUB,
                invalidateOnRefresh: true,
              },
            },
          );
        });
      });

      gsap.matchMedia().add(MEDIA.phone, () => {
        for (const item of items) {
          gsap.from(item, {
            y: 70,
            rotation: 2.5,
            duration: DURATION.reveal,
            ease: EASE.out,
            scrollTrigger: { trigger: item.parentElement, start: "top 92%", once: true },
          });
        }
      });
    },
    { scope: rootRef, dependencies: [cards.length], revertOnUpdate: true },
  );

  return (
    // The middle card sits lower, so the row reads as a sequence.
    <ul ref={rootRef} className="relative grid gap-5 md:grid-cols-3 md:gap-6 md:pb-12">
      {cards.map((card, index) => (
        <li
          key={card.id}
          data-intro-item
          className={index === 1 ? "relative md:top-12" : "relative"}
        >
          <Link
            data-sector-card
            href={card.href}
            className="group/card relative block overflow-hidden bg-ink-950 text-paper"
          >
            <Picture
              src={card.picture}
              alt=""
              sizes="(min-width: 80rem) 25rem, (min-width: 48rem) 33vw, 100vw"
              className="aspect-4/3 md:aspect-4/5"
            >
              <Clip src={card.clip} />
            </Picture>
            <span
              aria-hidden="true"
              className="absolute inset-0 bg-linear-to-t from-ink-950/90 via-ink-950/15 to-transparent"
            />
            <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6 lg:p-8">
              <span className="font-display text-h3">{card.label}</span>
              <span
                aria-hidden="true"
                className="mb-3 h-px w-8 shrink-0 bg-gold-400 transition-[width] duration-slow ease-out-expo group-hover/card:w-16"
              />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
