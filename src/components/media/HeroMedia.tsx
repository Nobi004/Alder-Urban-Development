import Image from "next/image";
import { heroMedia } from "@/lib/config/site";
import { HeroVideo } from "./HeroVideo";

/**
 * The hero's replaceable media layer.
 *
 * Renders whichever slot `siteConfig.heroMedia` declares, and otherwise falls
 * back to `HeroMediaFallback` — an abstract architectural atmosphere built
 * from gradients and a two-rhythm grid. It is intentionally *not* photographic:
 * with no approved Alder imagery supplied, anything picture-like would imply
 * company assets that do not exist.
 *
 * Swapping in real media is a single config edit; nothing in this file changes.
 */
export function HeroMedia() {
  if (heroMedia?.kind === "video") {
    return (
      <HeroVideo
        src={heroMedia.src}
        poster={heroMedia.poster}
        srcWebm={heroMedia.srcWebm}
        srcMobile={heroMedia.srcMobile}
      />
    );
  }

  if (heroMedia?.kind === "image") {
    return (
      <Image
        src={heroMedia.src}
        alt={heroMedia.alt}
        fill
        priority
        sizes="100vw"
        className="object-cover"
      />
    );
  }

  return <HeroMediaFallback />;
}

/**
 * Designed fallback backdrop.
 *
 * Layer order, back to front:
 *  1. base ink surface
 *  2. fine module grid (6rem) — drawing paper
 *  3. coarse grid (32rem)   — facade module, gives the eye a scale reference
 *  4. gold light pool       — the "sun", mirrored per reading direction
 *  5. light shaft           — diagonal wash, also direction-aware
 *  6. vignette              — pulls the eye back toward the centre
 *
 * Geometry comes from `--hero-glow-x` / `--hero-shaft`, which `tokens.css`
 * mirrors under `html[dir="rtl"]`, so the composition re-frames for Arabic
 * instead of simply mirroring a bitmap.
 */
function HeroMediaFallback() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-ink-950"
    >
      {/* 2 + 3 — architectural grids */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: [
            "linear-gradient(to right, rgba(245, 242, 236, 0.035) 1px, transparent 1px)",
            "linear-gradient(to bottom, rgba(245, 242, 236, 0.035) 1px, transparent 1px)",
          ].join(", "),
          backgroundSize: "6rem 6rem",
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: [
            "linear-gradient(to right, rgba(245, 242, 236, 0.06) 1px, transparent 1px)",
            "linear-gradient(to bottom, rgba(245, 242, 236, 0.06) 1px, transparent 1px)",
          ].join(", "),
          backgroundSize: "32rem 32rem",
        }}
      />

      {/* 4 — light pool */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(130% 95% at var(--hero-glow-x, 18%) 6%, rgba(216, 165, 49, 0.30) 0%, rgba(216, 165, 49, 0.10) 34%, transparent 62%)",
        }}
      />

      {/* 5 — light shaft */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(var(--hero-shaft, 104deg), transparent 40%, rgba(242, 201, 76, 0.13) 51%, transparent 63%)",
        }}
      />

      {/* 6 — vignette */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(125% 105% at 50% 45%, transparent 38%, rgba(0, 0, 0, 0.72) 100%)",
        }}
      />
    </div>
  );
}
