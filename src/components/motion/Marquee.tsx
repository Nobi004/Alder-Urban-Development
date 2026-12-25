"use client";

import { useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { gsap } from "@/lib/motion/gsap";
import { MEDIA } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";
import { cn } from "@/lib/utils/cn";

interface MarqueeProps {
  /**
   * One group of styled inline content. It is repeated, so it must carry its
   * own trailing space (padding, not a text space) and contain no `id`s.
   */
  children: React.ReactNode;
  /** Accessible name of the button while the ribbon moves. */
  pauseLabel: string;
  /** Accessible name of the button while the ribbon is paused. */
  playLabel: string;
  className?: string;
}

/** Base drift in px/s. */
const SPEED = { phone: 40, desktop: 60 } as const;
/** Page scrolling multiplies the drift by at most this much. */
const MAX_BOOST = 4;
/** Page scroll speed (px/s) that adds one more multiple of the base drift. */
const SCROLL_PER_BOOST = 600;
/** How quickly the drift settles on its target speed; higher is quicker. */
const RESPONSE = 4;

/**
 * Endless text ribbon. It drifts slowly, and follows the speed and direction
 * of page scrolling. The drift is mirrored in RTL.
 *
 * The server renders one static group; copies are added after measuring. With
 * reduced motion or no JavaScript that one group simply wraps.
 */
export function Marquee({
  children,
  pauseLabel,
  playLabel,
  className,
}: MarqueeProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  // The ticker reads the ref, so pausing does not restart the effect.
  const pausedRef = useRef(false);
  const [paused, setPaused] = useState(false);
  const [copies, setCopies] = useState(0);

  useScopedGsap(
    () => {
      const mm = gsap.matchMedia();

      mm.add(MEDIA.any, () => {
        const viewport = viewportRef.current;
        const track = trackRef.current;
        const group = groupRef.current;
        if (!viewport || !track || !group) return;

        let distance = 0;
        let baseSpeed: number = SPEED.desktop;
        let sign = -1;
        let position = 0;
        let velocity = 0;
        let direction = 1;
        let lastScroll = 0;
        let onScreen = false;

        const measure = () => {
          // Fractional width: a rounded one would show as a small jump.
          distance = group.getBoundingClientRect().width;
          if (!distance) return;
          baseSpeed = window.innerWidth < 768 ? SPEED.phone : SPEED.desktop;
          // In RTL the copies overflow to the left, so the track moves right.
          sign = getComputedStyle(viewport).direction === "rtl" ? 1 : -1;
          // Up to one whole group is off screen; the copies alone must fill.
          setCopies(Math.ceil(viewport.clientWidth / distance));
        };

        const tick = (_time: number, deltaMs: number) => {
          const scroll = window.scrollY;
          const scrolled = scroll - lastScroll;
          lastScroll = scroll;
          if (pausedRef.current || !distance || deltaMs <= 0) return;

          const dt = Math.min(deltaMs / 1000, 0.1);
          if (scrolled) direction = Math.sign(scrolled);
          const boost = Math.min(
            1 + Math.abs(scrolled) / dt / SCROLL_PER_BOOST,
            MAX_BOOST,
          );
          const target = direction * baseSpeed * boost;
          velocity += (target - velocity) * (1 - Math.exp(-RESPONSE * dt));

          position = gsap.utils.wrap(0, distance, position + velocity * dt);
          track.style.transform = `translate3d(${sign * position}px, 0, 0)`;
        };

        const sync = () => {
          gsap.ticker.remove(tick);
          if (!onScreen || document.hidden) return;
          lastScroll = window.scrollY;
          gsap.ticker.add(tick);
        };

        // Also fires once on start, and when a web font changes the width.
        const resize = new ResizeObserver(measure);
        resize.observe(viewport);
        resize.observe(group);

        const visibility = new IntersectionObserver((entries) => {
          onScreen = entries[entries.length - 1]?.isIntersecting ?? false;
          sync();
        });
        visibility.observe(viewport);
        document.addEventListener("visibilitychange", sync);

        return () => {
          gsap.ticker.remove(tick);
          resize.disconnect();
          visibility.disconnect();
          document.removeEventListener("visibilitychange", sync);
          track.style.transform = "";
        };
      });
    },
    { scope: viewportRef },
  );

  const togglePaused = () => {
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
  };

  const Icon = paused ? Play : Pause;

  return (
    <div className={cn("flex w-full items-center gap-4", className)}>
      <div ref={viewportRef} className="min-w-0 flex-1 overflow-x-clip">
        <div
          ref={trackRef}
          className="flex w-max motion-reduce:w-auto noscript:w-auto"
        >
          <div
            ref={groupRef}
            className="shrink-0 whitespace-nowrap motion-reduce:shrink motion-reduce:whitespace-normal noscript:shrink noscript:whitespace-normal"
          >
            {children}
          </div>
          {Array.from({ length: copies }, (_, index) => (
            <div
              key={index}
              aria-hidden="true"
              inert
              className="shrink-0 whitespace-nowrap motion-reduce:hidden"
            >
              {children}
            </div>
          ))}
        </div>
      </div>

      {/* Inherits the text colour, so it works on light and dark sections. */}
      <button
        type="button"
        onClick={togglePaused}
        aria-label={paused ? playLabel : pauseLabel}
        className="me-5 grid size-9 shrink-0 cursor-pointer place-items-center border border-current/30 transition-colors duration-fast ease-out-expo hover:border-gold-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-600 motion-reduce:hidden noscript:hidden"
      >
        <Icon aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}
