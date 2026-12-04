"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";

interface HeroVideoProps {
  src: string;
  poster: string;
}

/**
 * Looping hero background video.
 *
 * Deliberately conservative:
 *  - `preload="none"` + a poster means nothing downloads until the browser
 *    decides to play, so the first paint is the poster, not a black frame;
 *  - it is `aria-hidden` and removed from the tab order — decorative only;
 *  - playback is started from JS *only* when the user has not asked for
 *    reduced motion, rather than setting `autoPlay` and pausing afterwards
 *    (which would flash motion at exactly the users who opted out).
 */
export function HeroVideo({ src, poster }: HeroVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || prefersReducedMotion()) return;

    // Autoplay is muted + playsInline, so it is allowed; a rejected promise
    // just means the poster stays, which is the intended fallback.
    void video.play().catch(() => undefined);
  }, []);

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
    >
      <source src={src} />
    </video>
  );
}
