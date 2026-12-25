"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { gsap } from "@/lib/motion/gsap";
import { DURATION, EASE, MEDIA } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";
import { Magnetic } from "@/components/motion/Magnetic";
import { cn } from "@/lib/utils/cn";

type DraggableInstance = InstanceType<(typeof import("@/lib/motion/drag"))["Draggable"]>;

/** Share of its frame an image lags behind while the strip moves. */
const PARALLAX = 0.08;

/** 0 to 1. High, so the strip gives only a little past the first and last slide. */
const EDGE_RESISTANCE = 0.85;

/** Scale the image settles from when the gallery opens. */
const OPENING_SCALE = 1.12;

export interface GalleryItem {
  src: string;
  alt: string;
}

interface GalleryProps {
  items: readonly GalleryItem[];
  /** Accessible name for the region. */
  label: string;
  previousLabel: string;
  nextLabel: string;
  /** "Image {current} of {total}" with `{current}` / `{total}` placeholders. */
  statusTemplate: string;
  /** Rendered above the frame (e.g. the demo chip). */
  header?: React.ReactNode;
  className?: string;
}

/**
 * Stills filmstrip: the hospitality "visual tour".
 *
 * No auto-advance (motion is user-driven only). Buttons, arrow keys and drag
 * all move one strip of slides. The strip follows the page direction, so in
 * Arabic the next slide is on the left. React only knows the settled slide;
 * GSAP owns the position in between.
 */
export function Gallery({
  items,
  label,
  previousLabel,
  nextLabel,
  statusTemplate,
  header,
  className,
}: GalleryProps) {
  const total = items.length;
  const [settled, setSettled] = useState(0);
  const index = Math.min(settled, total - 1);

  const windowRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  /** The slide the strip rests on or is heading to. */
  const targetRef = useRef(0);
  const goRef = useRef<(delta: number) => void>(() => {});

  useScopedGsap(
    () => {
      const frame = windowRef.current;
      const zoom = zoomRef.current;
      const strip = stripRef.current;
      if (!frame || !zoom || !strip) return;

      const rtl = getComputedStyle(frame).direction === "rtl";
      /** Physical side the next slide is on: 1 is right, -1 is left. */
      const side = rtl ? -1 : 1;
      const layers = Array.from(strip.children, (slide) => slide.firstElementChild as HTMLElement);

      let width = frame.getBoundingClientRect().width;
      let motion = false;
      let near = false;
      let draggable: DraggableInstance | undefined;
      /** Changes whenever drag is switched off, so a late import is ignored. */
      let dragRun = 0;

      const position = () => Number(gsap.getProperty(strip, "x"));
      const restingX = (slide: number) => -side * slide * width;
      const nearest = (x: number) =>
        width ? gsap.utils.clamp(0, total - 1, Math.round((-side * x) / width)) : 0;

      // The gap this opens in a slide is always on the part that is off screen,
      // so the images need no extra width.
      const renderParallax = () => {
        if (!width) return;
        const x = position();
        layers.forEach((layer, slide) => {
          const offset = gsap.utils.clamp(-1, 1, side * slide + x / width);
          layer.style.transform =
            Math.abs(offset) < 0.0005 ? "" : `translateX(${-offset * PARALLAX * 100}%)`;
        });
      };

      const settle = (slide: number) => {
        targetRef.current = slide;
        setSettled(slide);
      };

      const jumpTo = (slide: number) => {
        gsap.killTweensOf(strip);
        gsap.set(strip, { x: restingX(slide) });
        renderParallax();
        settle(slide);
      };

      const moveTo = (slide: number) => {
        if (!motion) {
          jumpTo(slide);
          return;
        }
        gsap.killTweensOf(strip);
        gsap.to(strip, {
          x: restingX(slide),
          duration: DURATION.slow,
          ease: EASE.out,
          onUpdate: renderParallax,
        });
        settle(slide);
      };

      goRef.current = (delta) => {
        // The hand on the strip wins over the keyboard.
        if (total < 2 || draggable?.isPressed) return;
        moveTo((targetRef.current + delta + total) % total);
      };

      const bounds = () => {
        const last = restingX(total - 1);
        return { minX: Math.min(0, last), maxX: Math.max(0, last) };
      };

      const startDrag = () => {
        if (!motion || !near || total < 2) return;
        const run = ++dragRun;
        void import("@/lib/motion/drag")
          .then(({ Draggable }) => {
            if (run !== dragRun) return;
            [draggable] = Draggable.create(strip, {
              type: "x",
              // The frame does not move, so it also catches a press beside the
              // strip while it is pulled past an end.
              trigger: frame,
              bounds: bounds(),
              edgeResistance: EDGE_RESISTANCE,
              inertia: true,
              minDuration: DURATION.base,
              maxDuration: DURATION.reveal,
              snap: { x: (x: number) => restingX(nearest(x)) },
              // Fingers moving up or down scroll the page (touch-action: pan-y).
              allowNativeTouchScrolling: true,
              allowContextMenu: true,
              // Otherwise the strip is raised above the scrim.
              zIndexBoost: false,
              // Set by Draggable, so the hand only shows once dragging works.
              cursor: "grab",
              activeCursor: "grabbing",
              onDrag: renderParallax,
              onThrowUpdate: renderParallax,
              onThrowComplete: () => {
                renderParallax();
                settle(nearest(position()));
              },
              onRelease() {
                if (this.isThrowing) {
                  targetRef.current = nearest(this.endX);
                  return;
                }
                // A press stops a running tween. Without a drag nothing would
                // finish the move, and the strip would rest between slides.
                const slide = nearest(position());
                if (Math.abs(position() - restingX(slide)) > 0.5) moveTo(slide);
              },
            });
          })
          // Buttons and keys still work without it.
          .catch(() => {});
      };

      const stopDrag = () => {
        dragRun += 1;
        draggable?.kill();
        draggable = undefined;
      };

      jumpTo(Math.min(targetRef.current, total - 1));

      const resizeObserver = new ResizeObserver(([entry]) => {
        if (!entry || entry.contentRect.width === width) return;
        width = entry.contentRect.width;
        jumpTo(targetRef.current);
        draggable?.applyBounds(bounds());
      });
      resizeObserver.observe(frame);

      const nearObserver = new IntersectionObserver(
        ([entry]) => {
          if (!entry?.isIntersecting) return;
          nearObserver.disconnect();
          near = true;
          // Clipped slides never count as visible, so lazy loading would only
          // start when they are already sliding in.
          strip.querySelectorAll("img").forEach((image) => {
            image.loading = "eager";
          });
          startDrag();
        },
        { rootMargin: "100% 0px" },
      );
      nearObserver.observe(frame);

      gsap.matchMedia().add(MEDIA.any, () => {
        motion = true;
        startDrag();

        let opening: gsap.core.Timeline | undefined;
        const enterObserver = new IntersectionObserver(
          ([entry]) => {
            if (!entry) return;
            if (!opening) {
              const { top, bottom } = entry.boundingClientRect;
              // Already on screen: closing it now would be a flash.
              if (top < window.innerHeight && bottom > 0) {
                enterObserver.disconnect();
                return;
              }
              const defaults = { duration: DURATION.reveal, ease: EASE.out };
              opening = gsap
                .timeline({ paused: true, defaults })
                .fromTo(
                  frame,
                  { clipPath: rtl ? "inset(0% 0% 0% 100%)" : "inset(0% 100% 0% 0%)" },
                  { clipPath: "inset(0% 0% 0% 0%)", clearProps: "clipPath" },
                  0,
                )
                .fromTo(zoom, { scale: OPENING_SCALE }, { scale: 1, clearProps: "transform" }, 0);
            } else if (entry.isIntersecting) {
              enterObserver.disconnect();
              opening.play();
            }
          },
          // A little inside the screen, so the opening is seen.
          { rootMargin: "0px 0px -15% 0px" },
        );
        enterObserver.observe(frame);

        return () => {
          motion = false;
          enterObserver.disconnect();
          opening?.revert();
          stopDrag();
          // Drag or a tween may have been stopped between two slides.
          jumpTo(targetRef.current);
        };
      });

      return () => {
        stopDrag();
        resizeObserver.disconnect();
        nearObserver.disconnect();
        gsap.killTweensOf(strip);
        goRef.current = () => {};
      };
    },
    { dependencies: [total], revertOnUpdate: true },
  );

  if (total === 0) return null;

  return (
    <figure
      aria-label={label}
      className={cn("w-full", className)}
      onKeyDown={(event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        // The key follows the eye: in Arabic the next slide is on the left.
        const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
        goRef.current((event.key === "ArrowLeft") === rtl ? 1 : -1);
      }}
    >
      {header}

      <div className="relative mt-5 overflow-hidden border border-white/10 bg-ink-900">
        <div
          ref={windowRef}
          data-cursor-label-target={total > 1 ? "" : undefined}
          className="relative aspect-[16/10] w-full overflow-hidden sm:aspect-[16/9]"
        >
          <div ref={zoomRef} className="absolute inset-0">
            <div ref={stripRef} className="flex size-full select-none">
              {items.map((item, slide) => (
                <div
                  key={`${slide}-${item.src}`}
                  aria-hidden={slide !== index}
                  className="relative h-full w-full shrink-0 overflow-hidden"
                >
                  <div className="absolute inset-0">
                    <Image
                      src={item.src}
                      alt={item.alt}
                      fill
                      draggable={false}
                      sizes="(min-width: 1024px) 40vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
          {/* Legibility scrim for the controls */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-ink-950/85 to-transparent"
          />
        </div>

        <figcaption className="flex items-center justify-between gap-4 border-t border-white/10 px-4 py-3">
          <p
            aria-live="polite"
            className="text-[0.68rem] tracking-[0.18em] text-ink-300 uppercase tabular-nums rtl:tracking-normal"
          >
            {statusTemplate
              .replace("{current}", String(index + 1))
              .replace("{total}", String(total))}
          </p>

          {total > 1 ? (
            <div className="flex items-center gap-2">
              <Magnetic>
                <button
                  type="button"
                  onClick={() => goRef.current(-1)}
                  aria-label={previousLabel}
                  className="grid size-9 place-items-center border border-white/15 text-paper transition-colors duration-fast ease-out-expo hover:border-gold-400 hover:text-gold-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-600"
                >
                  <ArrowLeft aria-hidden="true" className="size-4 rtl:rotate-180" />
                </button>
              </Magnetic>
              <Magnetic>
                <button
                  type="button"
                  onClick={() => goRef.current(1)}
                  aria-label={nextLabel}
                  className="grid size-9 place-items-center border border-white/15 text-paper transition-colors duration-fast ease-out-expo hover:border-gold-400 hover:text-gold-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-600"
                >
                  <ArrowRight aria-hidden="true" className="size-4 rtl:rotate-180" />
                </button>
              </Magnetic>
            </div>
          ) : null}
        </figcaption>
      </div>
    </figure>
  );
}
