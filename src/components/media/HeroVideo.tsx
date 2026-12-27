"use client";

import { useEffect, useRef } from "react";
import type { HeroFootage } from "@/lib/config/site";
import { startVideo } from "@/lib/motion/clip";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";

interface HeroVideoProps {
  wide: HeroFootage;
  phone: HeroFootage;
  phoneQuery: string;
}

/**
 * Looping hero footage. Decorative, so hidden from assistive technology.
 *
 * Nothing downloads until JavaScript has picked a source and knows the visitor
 * accepts motion. Until the first frame is ready the element is transparent and
 * the still below it shows.
 */
export function HeroVideo({ wide, phone, phoneQuery }: HeroVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || prefersReducedMotion()) return;

    const footage = window.matchMedia(phoneQuery).matches ? phone : wide;
    const vp9 = video.canPlayType('video/webm; codecs="vp9"') !== "";
    video.src = (vp9 && footage.srcWebm) || footage.src;

    // Autoplay is muted + playsInline, so it is usually allowed. If not, the
    // still stays until the visitor taps.
    video.load();
    let visible = true;
    // `MotionPause` marks the section when the visitor stops the footage.
    const isWanted = () => visible && !video.closest("[data-motion-paused]");
    const start = () => void startVideo(video, isWanted).catch(() => undefined);
    start();

    // Far-from-viewport pause: stop burning CPU/battery once the hero has
    // scrolled away, resume when it returns. The observer fires once on
    // observe, so the initial play above is simply confirmed (or reversed)
    // by the first callback.
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (isWanted()) start();
        else video.pause();
      },
      { threshold: 0 },
    );
    observer.observe(video);

    return () => {
      observer.disconnect();
      visible = false;
      // Next.js keeps the previous page mounted but hidden after navigation.
      video.pause();
    };
  }, [wide, phone, phoneQuery]);

  return (
    <video
      ref={videoRef}
      className="absolute inset-0 size-full object-cover object-[72%_50%] max-md:h-[74%] max-md:object-center rtl:object-[28%_50%]"
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
      tabIndex={-1}
    />
  );
}
