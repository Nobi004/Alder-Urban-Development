# `public/media/`

Reserved for the cinematic media used by the homepage.

## Expected contents

| Asset | Used by | Notes |
| --- | --- | --- |
| `hero-poster.jpg` | `src/components/sections/HomeHero.tsx` | ≤ 400 KB, AVIF/WebP, ≥ 2400 px wide |
| `hero-loop.mp4` / `.webm` | same | muted, `playsInline`, `preload="none"`, poster required |
| Section stills (`food-*.jpg`, `hospitality-*.jpg`, `fuel-*.jpg`) | each section component | art-directed, consistent grade |

## Rules

- Ship a poster image for every video so the first frame is instant and the
  page still reads correctly with `prefers-reduced-motion` (video autoplay is
  disabled in that mode).
- Do not commit unlicensed stock. Every asset must be owned or licensed for
  commercial use in Saudi Arabia.
- Keep raw/master files out of this folder — only optimised web deliverables.
