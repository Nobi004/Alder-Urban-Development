"use client";

import type { CSSProperties } from "react";
import { useId, useRef } from "react";
import Image from "next/image";
import { gsap } from "@/lib/motion/gsap";
import { EASE, MEDIA, SCRUB } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";
import { cn } from "@/lib/utils/cn";

interface Room {
  id: string;
  name: string;
  description: string;
  image?: string;
  imageAlt?: string;
  /** Short labels at the foot of the card. */
  features?: readonly string[];
}

interface RoomStackProps {
  title: string;
  rooms: readonly Room[];
}

/** How a card looks once the next one covers it. */
const COVERED_SCALE = 0.94;
const COVERED_DIM = 0.55;
/** Image zoom when its card enters the screen. */
const IMAGE_ZOOM = 1.12;

/**
 * Cards stick only on a tall enough screen, with motion allowed and JavaScript
 * on. Everyone else gets a plain list. The extra bottom margin is larger for
 * earlier cards, so the whole stack lets go of the screen at the same moment.
 */
const STICKY =
  "[@media_screen_and_(min-height:40em)_and_(prefers-reduced-motion:no-preference)_and_(scripting:enabled)]:sticky " +
  "[@media_screen_and_(min-height:40em)_and_(prefers-reduced-motion:no-preference)_and_(scripting:enabled)]:mb-[calc(1.5rem_+_(var(--last)_-_var(--index))_*_1rem)]";

/** Large room cards that stack on top of each other as the page scrolls. */
export function RoomStack({ title, rooms }: RoomStackProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const titleId = useId();

  useScopedGsap(
    () => {
      const list = listRef.current;
      if (!list) return;
      const items = Array.from(list.children) as HTMLElement[];

      // A stuck card's position says nothing about the scroll, so measure from
      // the list, which never sticks, and add up the heights above the card.
      const naturalTop = (index: number) =>
        items
          .slice(0, index)
          .reduce(
            (sum, item) =>
              sum + item.offsetHeight + parseFloat(getComputedStyle(item).marginBottom),
            0,
          );
      /** The scroll position where the card reaches its sticky top. */
      const landed = (index: number) =>
        `top+=${naturalTop(index)} top+=${parseFloat(getComputedStyle(items[index]).top)}`;

      gsap.matchMedia().add(
        {
          full: MEDIA.tabletUp,
          phone: MEDIA.phone,
          // Only here to run this again when the screen height crosses the
          // limit in `STICKY`.
          tall: `(min-height: 40em) and ${MEDIA.any}`,
        },
        (context) => {
          const full = Boolean(context.conditions?.full);

          items.forEach((item, index) => {
            const image = item.querySelector("[data-room-image]");
            if (full && image) {
              gsap.fromTo(
                image,
                { scale: IMAGE_ZOOM },
                {
                  scale: 1,
                  ease: EASE.scrub,
                  scrollTrigger: {
                    trigger: list,
                    start: () => `top+=${naturalTop(index)} bottom`,
                    end: () => landed(index),
                    scrub: SCRUB,
                  },
                },
              );
            }

            // The last card is never covered, and cards that do not stick must
            // not dim. CSS decides that, so ask it.
            if (index === items.length - 1) return;
            if (getComputedStyle(item).position !== "sticky") return;

            // From this card landing to the next one landing on top of it.
            const timeline = gsap.timeline({
              defaults: { ease: EASE.scrub, duration: 1 },
              scrollTrigger: {
                trigger: list,
                start: () => landed(index),
                end: () => landed(index + 1),
                scrub: SCRUB,
              },
            });
            timeline.fromTo(
              item.querySelector("[data-room-dim]"),
              { opacity: 0 },
              { opacity: COVERED_DIM },
              0,
            );
            if (full) {
              timeline.fromTo(
                item.querySelector("[data-room-card]"),
                { scale: 1 },
                { scale: COVERED_SCALE },
                0,
              );
            }
          });
        },
      );
    },
    { scope: listRef },
  );

  if (rooms.length === 0) return null;

  return (
    <div className="mt-16 md:mt-24">
      <h3 id={titleId} className="text-small font-semibold text-accent">
        {title}
      </h3>
      {/* Flex, so the last card's margin stays inside the list and gives the
          stack room to hold. */}
      <ul
        ref={listRef}
        aria-labelledby={titleId}
        className="mt-6 flex flex-col"
        style={{ "--last": rooms.length - 1 } as CSSProperties}
      >
        {rooms.map((room, index) => (
          <li
            key={room.id}
            className={cn("top-[calc(6.5rem_+_var(--index)_*_1rem)] mb-6", STICKY)}
            style={{ "--index": index } as CSSProperties}
          >
            {/* The minimum height keeps cards even, so each covers the one
                before, and leaves the lowest card fully on screen. The scale
                starts from the top edge, which stays visible in the stack. */}
            <article
              data-room-card
              className={cn(
                "relative flex origin-top flex-col overflow-hidden border border-white/10 bg-ink-900",
                "min-h-[min(30rem,calc(100svh_-_8rem_-_var(--last)_*_1rem))]",
                "md:min-h-[max(22rem,min(70svh,48rem,calc(100svh_-_8rem_-_var(--last)_*_1rem)))]",
                room.image
                  ? "md:grid md:grid-cols-[42fr_58fr]"
                  : "bg-linear-to-br from-ink-700/60 to-ink-900",
              )}
            >
              {room.image ? (
                <div className="relative aspect-4/3 max-h-[max(14rem,42svh)] w-full shrink-0 overflow-hidden md:order-last md:aspect-auto md:max-h-none">
                  <div data-room-image className="absolute inset-0">
                    {/* Wider than the column: a tall card crops the sides. */}
                    <Image
                      src={room.image}
                      alt={room.imageAlt ?? ""}
                      fill
                      loading="lazy"
                      sizes="(min-width: 80rem) 60rem, (min-width: 48rem) 75vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                </div>
              ) : null}

              <div className="flex min-w-0 flex-1 flex-col p-6 md:p-8 lg:p-12">
                <div
                  className={cn(
                    !room.image && "md:grid md:grid-cols-2 md:items-end md:gap-12",
                  )}
                >
                  <h4 className="font-display text-h2 font-normal tracking-display wrap-break-word text-paper">
                    {room.name}
                  </h4>
                  <p
                    className={cn(
                      "mt-4 max-w-prose text-body text-muted",
                      !room.image && "md:mt-0",
                    )}
                  >
                    {room.description}
                  </p>
                </div>
                {room.features && room.features.length > 0 && (
                  <ul className="mt-auto flex flex-wrap gap-2 pt-8">
                    {room.features.map((feature) => (
                      <li key={feature} className="border border-line px-3 py-1.5 text-label">
                        {feature}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div
                data-room-dim
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-ink-950 opacity-0"
              />
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}
