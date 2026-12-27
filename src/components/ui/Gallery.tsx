"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { Clip } from "@/components/media/Clip";
import { loadClip, playClip, startVideo, stopClip } from "@/lib/motion/clip";
import { gsap, ScrollTrigger } from "@/lib/motion/gsap";
import { DURATION, EASE, MEDIA, SCRUB } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";
import { Magnetic } from "@/components/motion/Magnetic";
import { cn } from "@/lib/utils/cn";

type DraggableInstance = InstanceType<(typeof import("@/lib/motion/drag"))["Draggable"]>;

/** Share of its frame an image lags behind while the strip moves. */
const PARALLAX = 0.08;

/** 0 to 1. High, so the strip gives only a little past the first and last slide. */
const EDGE_RESISTANCE = 0.85;

/** Share of the frame the word on a slide runs ahead while the strip moves. */
const WORD_PARALLAX = 0.35;

/** Scale the image settles from while the gallery opens. */
const OPENING_SCALE = 1.35;

export interface GalleryItem {
  src: string;
  alt: string;
  /** A shot of up to five seconds that ends on `src`. */
  clip?: string;
  phoneClip?: string;
  /** One word over the picture. */
  title?: string;
}

interface GalleryProps {
  items: readonly GalleryItem[];
  /** Accessible name for the region. */
  label: string;
  previousLabel: string;
  nextLabel: string;
  playLabel: string;
  pauseLabel: string;
  /** "Image {current} of {total}" with `{current}` / `{total}` placeholders. */
  statusTemplate: string;
  /** Rendered above the frame (e.g. the demo chip). */
  header?: React.ReactNode;
  className?: string;
}

/**
 * A filmstrip. The clips play through once while it is on screen, until the
 * visitor pauses or moves it. Buttons, arrow keys and drag all move one strip
 * of slides. The strip follows the page direction, so in
 * Arabic the next slide is on the left. React only knows the settled slide;
 * GSAP owns the position in between.
 */
export function Gallery({
  items,
  label,
  previousLabel,
  nextLabel,
  playLabel,
  pauseLabel,
  statusTemplate,
  header,
  className,
}: GalleryProps) {
  const total = items.length;
  const [settled, setSettled] = useState(0);
  const index = Math.min(settled, total - 1);

  const [playing, setPlaying] = useState(false);
  const hasClips = items.some((item) => item.clip);

  const boxRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  /** The slide the strip rests on or is heading to. */
  const targetRef = useRef(0);
  const goRef = useRef<(delta: number) => void>(() => {});
  const toggleRef = useRef<() => void>(() => {});

  useScopedGsap(
    () => {
      const frame = windowRef.current;
      const zoom = zoomRef.current;
      const strip = stripRef.current;
      const box = boxRef.current;
      if (!frame || !zoom || !strip || !box) return;

      const rtl = getComputedStyle(frame).direction === "rtl";
      /** Physical side the next slide is on: 1 is right, -1 is left. */
      const side = rtl ? -1 : 1;
      const layers = Array.from(strip.children, (slide) => slide.firstElementChild as HTMLElement);

      const words = Array.from(strip.children, (slide) => slide.querySelector<HTMLElement>("[data-word]"));
      const videos = Array.from(strip.children, (slide) => slide.querySelector("video"));
      const bars = gsap.utils.toArray<HTMLElement>("[data-bar]", box);

      let width = frame.getBoundingClientRect().width;
      let motion = false;
      let near = false;
      let onScreen = false;
      /** The clips lead from one slide to the next. */
      let tour = true;
      let paused = false;
      /** A clip plays, or will as soon as it has loaded. */
      let running = false;
      const setRunning = (value: boolean) => {
        running = value;
        setPlaying(value);
      };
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
          const word = words[slide];
          if (word) word.style.transform = `translateX(${offset * WORD_PARALLAX * width}px)`;
        });
      };

      /** One bar a slide, filled as far as its clip has played. */
      const paintBars = () => {
        bars.forEach((bar, slide) => {
          const video = videos[slide];
          let share = slide < targetRef.current ? 1 : 0;
          if (slide === targetRef.current) {
            share = motion && video?.duration ? video.currentTime / video.duration : 1;
          }
          bar.style.transform = `scaleX(${share.toFixed(3)})`;
        });
      };

      const stopShots = () => {
        videos.forEach(stopClip);
        setRunning(false);
      };

      const startShot = () => {
        if (!motion || !onScreen || paused) return;
        const slide = targetRef.current;
        videos.forEach((video, other) => {
          if (other !== slide) stopClip(video);
        });
        if (!videos[slide]) return;
        setRunning(true);
        // It cannot play: the still shows, and the button offers to try again.
        void playClip(videos[slide]).then((plays) => {
          if (!plays && targetRef.current === slide) setRunning(false);
        });
        void loadClip(videos[slide + 1]).catch(() => undefined);
      };

      const settle = (slide: number) => {
        const changed = slide !== targetRef.current;
        targetRef.current = slide;
        setSettled(slide);
        paintBars();
        if (changed) startShot();
      };

      toggleRef.current = () => {
        const video = videos[targetRef.current];
        if (!video) return;
        if (running) {
          paused = true;
          stopShots();
          return;
        }
        paused = false;
        tour = true;
        if (video.ended && targetRef.current === total - 1) moveTo(0);
        else if (video.ended || !video.currentTime) startShot();
        else {
          setRunning(true);
          void startVideo(video, () => running).catch(() => setRunning(false));
        }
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
        tour = false;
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
              onDrag: () => {
                tour = false;
                renderParallax();
              },
              onThrowUpdate: renderParallax,
              onThrowComplete: () => {
                renderParallax();
                settle(nearest(position()));
              },
              onRelease() {
                if (this.isThrowing) {
                  settle(nearest(this.endX));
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

        // The strip opens like a window while it scrolls in.
        const scrollTrigger = { trigger: box, start: "top 98%", end: "top 42%", scrub: SCRUB };
        gsap.fromTo(
          box,
          { clipPath: () => `inset(14% ${window.innerWidth < 768 ? 12 : 27}% 14% ${window.innerWidth < 768 ? 12 : 27}%)` },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            ease: EASE.scrub,
            scrollTrigger: { ...scrollTrigger, invalidateOnRefresh: true },
          },
        );
        gsap.fromTo(zoom, { scale: OPENING_SCALE }, { scale: 1, ease: EASE.scrub, scrollTrigger });

        ScrollTrigger.create({
          trigger: box,
          start: "top bottom+=100%",
          once: true,
          onEnter: () => void loadClip(videos[0]).catch(() => undefined),
        });
        // The footage plays only while the strip is well on screen.
        const visible = ScrollTrigger.create({
          trigger: box,
          start: "top 55%",
          end: "bottom 15%",
          onToggle: ({ isActive }) => {
            onScreen = isActive;
            if (isActive) startShot();
            else stopShots();
          },
        });
        onScreen = visible.isActive;
        if (onScreen) startShot();
        const ended = videos.map((video, slide) => {
          const next = () => {
            if (slide !== targetRef.current || !onScreen) return;
            // The three stages play through once, unless the visitor took over.
            if (tour && slide < total - 1 && !draggable?.isPressed) moveTo(slide + 1);
            else setRunning(false);
          };
          // Refused at first, then started by a tap.
          const started = () => {
            if (slide === targetRef.current && onScreen && !paused) setRunning(true);
          };
          video?.addEventListener("ended", next);
          video?.addEventListener("playing", started);
          return () => {
            video?.removeEventListener("ended", next);
            video?.removeEventListener("playing", started);
          };
        });
        gsap.ticker.add(paintBars);

        return () => {
          motion = false;
          onScreen = false;
          gsap.ticker.remove(paintBars);
          ended.forEach((remove) => remove());
          stopShots();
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
        toggleRef.current = () => {};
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

      <div ref={boxRef} className="relative overflow-hidden bg-ink-900 text-paper">
        <div
          ref={windowRef}
          data-cursor-label-target={total > 1 ? "" : undefined}
          // Low enough for its controls to fit on a phone held sideways.
          className="relative aspect-4/3 max-h-[max(12rem,calc(100svh_-_9.5rem))] w-full overflow-hidden sm:aspect-video lg:aspect-21/10"
        >
          <div ref={zoomRef} className="absolute inset-0">
            <div ref={stripRef} data-strip className="flex size-full select-none">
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
                      sizes="(min-width: 80rem) 72rem, 100vw"
                      className="object-cover"
                    />
                    {item.clip && <Clip src={item.clip} phoneSrc={item.phoneClip} />}
                  </div>
                  {/* Legibility scrim for the word */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-ink-950/85 to-transparent"
                  />
                  {item.title && (
                    <p
                      data-word
                      className="pointer-events-none absolute start-5 bottom-3 font-display text-display leading-none tracking-display md:start-10 md:bottom-7 rtl:bottom-6 md:rtl:bottom-10"
                    >
                      {item.title}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div aria-hidden="true" className="flex gap-1.5">
          {items.map((item, slide) => (
            <span key={`${slide}-${item.src}`} className="h-0.5 flex-1 bg-white/15">
              <span
                data-bar
                className="block h-full origin-left bg-gold-400 rtl:origin-right"
                style={slide === 0 ? undefined : { transform: "scaleX(0)" }}
              />
            </span>
          ))}
        </div>

        <figcaption className="flex items-center justify-between gap-4 px-4 py-3">
          <p
            // Silent while the clips move on by themselves.
            aria-live={playing ? "off" : "polite"}
            className="text-label text-paper/80 tabular-nums"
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
                  className="grid size-11 place-items-center border border-white/15 text-paper transition-colors duration-fast ease-out-expo hover:border-gold-400 hover:text-gold-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-600"
                >
                  <ArrowLeft aria-hidden="true" className="size-4 rtl:rotate-180" />
                </button>
              </Magnetic>
              {hasClips && (
                <button
                  type="button"
                  onClick={() => toggleRef.current()}
                  aria-label={playing ? pauseLabel : playLabel}
                  className="motion-reduce:hidden noscript:hidden grid size-11 place-items-center border border-white/15 text-paper transition-colors duration-fast ease-out-expo hover:border-gold-400 hover:text-gold-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-600"
                >
                  {playing ? (
                    <Pause aria-hidden="true" className="size-4" />
                  ) : (
                    <Play aria-hidden="true" className="size-4" />
                  )}
                </button>
              )}
              <Magnetic>
                <button
                  type="button"
                  onClick={() => goRef.current(1)}
                  aria-label={nextLabel}
                  className="grid size-11 place-items-center border border-white/15 text-paper transition-colors duration-fast ease-out-expo hover:border-gold-400 hover:text-gold-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-600"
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
