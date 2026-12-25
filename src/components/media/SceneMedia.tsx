"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";

export interface SceneMediaProps {
  /** 1080p H.264 master. */
  src: string;
  /** VP9 twin, when the encode exists. */
  srcWebm?: string;
  /** 720p H.264 for small screens. */
  srcMobile?: string;
  poster: string;
  /** Scene grade — an rgba() wash layered over the footage. */
  tint?: string;
}

/**
 * Sticky cinematic stage shared by the three sector scenes.
 *
 * Contract:
 *  - **No source is attached until the section approaches the viewport**
 *    (`rootMargin: 150%`), so a page with three scenes never downloads all
 *    of them up front; the poster paints the first frame.
 *  - Only the scene crossing the viewport centre plays; every other scene
 *    is paused, so at most one video decodes at a time.
 *  - Under `prefers-reduced-motion` no source is ever attached: the poster
 *    stays as a static still, exactly like `HeroVideo`.
 *  - Layers back-to-front: footage → scene tint → vignette → gold thread,
 *    matching the hero's atmosphere so the gold light connects the scenes.
 */
export function SceneMedia({
  src,
  srcWebm,
  srcMobile,
  poster,
  tint = "rgba(8, 10, 12, 0.42)",
}: SceneMediaProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || prefersReducedMotion()) return;

    let assigned = false;

    // `MotionPause` marks the section when the visitor stops the footage.
    const isPaused = () => video.closest("[data-motion-paused]") !== null;

    const inCentreBand = () => {
      const rect = video.getBoundingClientRect();
      const mid = window.innerHeight / 2;
      return rect.top < mid && rect.bottom > mid;
    };

    // 1 — lazy source: fetch only when the stage nears the viewport.
    const near = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || assigned) continue;
          assigned = true;
          const mobile = window.matchMedia("(max-width: 767px)").matches;
          const vp9 = video.canPlayType('video/webm; codecs="vp9"') !== "";
          if (mobile && srcMobile) video.src = srcMobile;
          else if (vp9 && srcWebm) video.src = srcWebm;
          else video.src = src;
          video.load();
          // A deep link may already sit inside the centre band.
          if (inCentreBand() && !isPaused()) void video.play().catch(() => undefined);
          near.disconnect();
        }
      },
      { rootMargin: "150% 0px" },
    );
    near.observe(video);

    // 2 — one video at a time: play only while crossing the centre band.
    const active = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (assigned && !isPaused()) void video.play().catch(() => undefined);
          } else {
            video.pause();
          }
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    active.observe(video);

    return () => {
      near.disconnect();
      active.disconnect();
      video.pause();
    };
  }, [src, srcWebm, srcMobile]);

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden bg-ink-950"
    >
      <video
        ref={videoRef}
        data-scene-video
        poster={poster}
        muted
        loop
        playsInline
        preload="none"
        tabIndex={-1}
        className="absolute inset-0 size-full object-cover"
      />

      {/* Scene grade */}
      <div className="absolute inset-0" style={{ background: tint }} />

      {/* Vignette — pulls the eye to centre, guarantees text contrast */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(122% 100% at 50% 42%, transparent 38%, rgba(0, 0, 0, 0.68) 100%)",
        }}
      />

      {/* Gold thread — direction-aware, same geometry as the hero */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(120% 88% at var(--hero-glow-x, 18%) 4%, rgba(216, 165, 49, 0.16) 0%, rgba(216, 165, 49, 0.05) 32%, transparent 58%)",
        }}
      />
    </div>
  );
}
