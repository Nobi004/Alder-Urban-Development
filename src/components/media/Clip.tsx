"use client";

import { useEffect, useRef } from "react";
import { releaseClip } from "@/lib/motion/clip";

interface ClipProps {
  src: string;
  /** A tall version for phones. */
  phoneSrc?: string;
  loop?: boolean;
}

/** The moving half of a shot. `src/lib/motion/clip.ts` loads and starts it. */
export function Clip({ src, phoneSrc, loop }: ClipProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  // Next.js keeps the pages a visitor has left, but hidden. This runs then too,
  // and the section that owns the shot loads it again when the page comes back.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    return () => releaseClip(video);
  }, []);

  return (
    <video
      ref={videoRef}
      data-src={src}
      data-phone-src={phoneSrc}
      className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-base"
      muted
      loop={loop}
      playsInline
      preload="none"
      aria-hidden="true"
      tabIndex={-1}
    />
  );
}
