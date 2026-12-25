# `public/media/`

Cinematic media for the homepage — licensed Pexels footage, re-encoded for the
web. **Every asset in this folder is documented in [`ASSET-LICENSES.md`](./ASSET-LICENSES.md)**
(source page, author, licence, frame provenance).

## Contents

| Asset | Used by | Notes |
| --- | --- | --- |
| `footage/hero-*` | `HeroMedia` | truck on a road at dusk; one framing per reading direction, one for phones |
| `footage/film-*` | `JourneyFilm` | six looping shots, wide and phone (`-phone`) |
| `footage/card-*`, `footage/station-*` | `SectorCards`, `StationStory` | short shots that play once |
| `footage/still-*` | gallery, news, contact | single frames |
| `hero.mp4` / `hero.webm` / `hero-720.mp4` / `hero-poster.jpg` | nothing (old) | Aerial twilight skyline film |
| `scene-food.mp4` / `.webm` / `-720.mp4` / `-poster.jpg` | nothing (old) | Aerial logistics yard |
| `scene-hospitality.mp4` / `.webm` / `-720.mp4` / `-poster.jpg` | nothing (old) | Chandelier lobby |
| `scene-fuel.mp4` / `.webm` / `-720.mp4` / `-poster.jpg` | nothing (old) | Dusk forecourt, unbranded |
| `gallery/*.jpg` | demo galleries (`src/lib/demo/*`) | frames extracted from the clips above |

## Rules

- Ship a poster image for every video so the first frame is instant and the
  page still reads correctly with `prefers-reduced-motion` (video autoplay is
  disabled in that mode).
- Do not commit unlicensed stock. Every asset must be owned or licensed for
  commercial use in Saudi Arabia — record it in `ASSET-LICENSES.md`.
- Keep raw/master files (`*-loop.mp4`, downloads) out of this folder — only
  optimised web deliverables.
- All media is tracked by Git LFS (see the repo `.gitattributes`).
