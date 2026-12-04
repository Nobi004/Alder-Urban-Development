# `public/brand/`

Brand assets for Alder Urban Development.

## Contents

| File | Consumed by | Notes |
| --- | --- | --- |
| `alder-logo.svg` | `src/components/ui/LogoMark.tsx` (header + footer) | Full stacked lockup: chrome skyline and pines, gold sun and swoosh, ALDER / URBAN wordmark. **Transparent background — the silver + gold artwork reads only on dark surfaces** (header dark glass, black footer). |
| `alder-logo-icon.svg` | `LogoMark` with `compact` | Icon-only crop of the same artwork and coordinates. |
| `../../src/app/icon.svg` | the browser (Next.js file convention) | Square favicon on a solid black plate — a favicon has to read on light browser chrome. |
| `../../src/app/favicon.ico` | legacy `/favicon.ico` requests | Same design, 64×64 BMP-encoded ICO, generated from the same palette. |

## Provenance

Rebuilt as vector SVG from the logo artwork supplied during the brand-identity
milestone (reference image: chat attachment, December 2026). Shapes and
palette are reconstructions:

- **Metallics are SVG gradients** — a multi-stop chrome ramp for the
  skyline, pines and ALDER; a gold ramp for the sun, swoosh and URBAN.
- **The wordmark uses a generic serif stack (Georgia)** because a standalone
  SVG served as `<img>` cannot load the site's webfonts. Letterforms are
  close, not identical, to the supplied artwork.
- The `gold-*` / `ink-*` values in `src/styles/tokens.css` were derived from
  the same artwork.

**This is not yet official brand-guideline output.** When authoritative
assets arrive:

1. Drop the files into this folder (keep the names above, or update the
   `src` prop in `LogoMark.tsx`).
2. Re-derive the colour tokens in `src/styles/tokens.css`.
3. Regenerate `src/app/icon.svg` / `favicon.ico` if the mark changes.
