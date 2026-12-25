"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";

interface HeroVideoProps {
  /** 1080p H.264 master. */
  src: string;
  poster: string;
  /** VP9 twin, when the encode exists. */
  srcWebm?: string;
  /** 720p H.264 for small screens. */
  srcMobile?: string;
}

/**
 * Looping hero background video.
 *
 * Deliberately conservative:
 *  - source selection mirrors `SceneMedia`: small screens get the 720p
 *    encode, VP9-capable players get the smaller WebM, everyone else the
 *    1080p H.264 master;
 *  - `preload="none"` + a poster means nothing downloads until the browser
 *    decides to play, so the first paint is the poster, not a black frame;
 *  - it is `aria-hidden` and removed from the tab order — decorative only;
 *  - playback is started from JS *only* when the user has not asked for
 *    reduced motion, rather than setting `autoPlay` and pausing afterwards
 *    (which would flash motion at exactly the users who opted out).
 */
export function HeroVideo({ src, poster, srcWebm, srcMobile }: HeroVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || prefersReducedMotion()) return;

    const mobile = window.matchMedia("(max-width: 767px)").matches;
    const vp9 = video.canPlayType('video/webm; codecs="vp9"') !== "";
    if (mobile && srcMobile) video.src = srcMobile;
    else if (vp9 && srcWebm) video.src = srcWebm;
    else video.src = src;

    // Autoplay is muted + playsInline, so it is allowed; a rejected promise
    // just means the poster stays, which is the intended fallback.
    video.load();
    void video.play().catch(() => undefined);

    // Far-from-viewport pause: stop burning CPU/battery once the hero has
    // scrolled away, resume when it returns. The observer fires once on
    // observe, so the initial play above is simply confirmed (or reversed)
    // by the first callback.
    const observer = new IntersectionObserver(
      ([entry]) => {
        // `MotionPause` marks the section when the visitor stops the footage.
        if (entry.isIntersecting && !video.closest("[data-motion-paused]")) {
          void video.play().catch(() => undefined);
        } else {
          video.pause();
        }
      },
      { threshold: 0 },
    );
    observer.observe(video);

    return () => {
      observer.disconnect();
      // Next.js keeps the previous page mounted but hidden after navigation.
      video.pause();
    };
  }, [src, srcWebm, srcMobile]);

  return (
    <video
      ref={videoRef}
      className="absolute inset-0 size-full object-cover"
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
      tabIndex={-1}
    />
  );
}
