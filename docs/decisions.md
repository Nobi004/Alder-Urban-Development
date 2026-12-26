# Decisions

## 2026-12-26 — Real footage instead of 3D

The owner found the 3D pictures and film cartoon-like and asked for real video.

- **All 3D media is replaced** by 12 clips from Pexels, which the owner approved.
  The free licence allows commercial use and editing.
- **The film keeps its six chapters** and still follows the scroll, but each shot
  now plays in real time. `three` and the 3D scene are removed; they are in git
  history.
- **One colour treatment** for every clip, so they look like one company.
- **The clips carry the Alder look**, at the owner's request. The truck, fuel
  station, forklift, cartons and a hotel display case are repainted with the Alder
  colours and logo, and other companies' names on them are removed
  (`scripts/brand-footage/`). The harvest, opening and refuelling shots have no
  suitable surface and stay unbranded.
- **Objects only.** Nothing is put on a person: they are not Alder staff. The
  lettering on one vest is blurred.
- The branded objects are not Alder property. Do not present them in text as real
  Alder vehicles, stations or hotels.
- The people in the clips are not Alder staff, so no text may say they are.

**Later:** replace the clips with Alder's own footage. Keep the file names in
`public/media/footage/` and no code changes.

## 2026-12-25 — Demo content behind one switch, and the redesign

**Decision:** the owner asked for a professional site with no empty fields, and
chose realistic demo content for everything that is missing.

- `DEMO_CONTENT` (on unless it is `false`) fills gaps from `src/lib/demo/`. For
  each field: published content, then demo content, then hide the block. One
  published article or role replaces the whole demo list.
- While it is on, the footer says the site shows sample content and every page
  is `noindex`. It is read at build time, so a change needs a new build.
- This is the only exception to the rule against invented company facts. Even
  demo content has no people, clients, partners, certificates or licence
  numbers. The email is at `example.com` and no real phone number starts with
  `+966 11 000`.
- **Look:** ivory sections for reading, green-black sections for pictures and
  film, gold only as an accent. One type scale, nothing below 13px.
- **Pictures** were rendered from our own 3D scene. Replaced by real footage on
  2026-12-26.

**Before launch:** put real content in the admin panel, set
`DEMO_CONTENT=false`, build again. Figures and office hours have no admin field
yet. The sentences in `messages/*.json` describe services in general terms and
stay on when demo content is off: the owner must confirm them.

## 2026-12-25 — 3D film drawn in the browser with three.js

**Replaced on 2026-12-26 by real footage (above).**

The owner asked for cinematic 3D that focuses on the products and the supply
chain. They approved a sample of two shots, then the full film of six on the homepage.

- **Live 3D, not video.** The film follows the scroll in both directions, works
  in both languages, and needs no footage.
- **Plain `three`, no React wrapper.** One scene, one component, less JavaScript.
  It loads only when the film is near the screen, so other pages do not pay for it.
- **Every model is made in code.** No model files to load, license or replace.
  The look is stylised, not photographic.
- **It replaces the food route and the fuel road.** Three held scenes on one page
  would tell the same story three times. The food and fuel lists stay, as rows.
- **It is 12 screens long**, so it has a visible "Skip the film" link.
- **The number of lights never changes.** Hiding one makes three.js rebuild every
  shader, which froze the page for two seconds. Dim a light, do not hide it.
- **Stills stand in** for reduced motion, no JavaScript and no WebGL.

## 2026-12-25 — Motion-led public site

**Decision**

- The public site gets the animation set in [animation-plan.md](animation-plan.md),
  built around one gold line that runs through the page.
- Only the scroll film is held on screen while it plays (first food and fuel, until the
  film replaced them). This replaces the "no pinning" rule in
  [video-motion-plan.md](video-motion-plan.md). Its other rules stay.
- "Pinned" is done with `position: sticky`, not ScrollTrigger's `pin`: `pin` uses
  `position: fixed`, which breaks inside the blurred section panels.
- `framer-motion` was removed. GSAP is the only animation engine.
- Smooth scroll uses Lenis, on desktop only. GSAP's ScrollSmoother moves the page
  with transforms, which breaks the `position: sticky` our scenes rely on.
- The hero entrance is CSS, not JavaScript. On a slow phone the page is visible
  before scripts run, so a scripted entrance would flash.

## 2026-12-25 — Vercel for the frontend now, VPS later

**Decision**

- The frontend stays on Vercel for now.
- We will buy a VPS later and move to it.
- The Render and Oracle VM setups are removed.

**Last commit that still had the removed files:** `1beb9a9`

| Removed | What it was |
| --- | --- |
| `render.yaml` | Render service and database definition |
| `deploy/deploy.sh` | VM deployment script |
| `docs/deployment-oracle-cloud.md` | Oracle Cloud deployment guide |

To read one again:

```bash
git show 1beb9a9:deploy/deploy.sh
```

**Kept for the VPS:** `deploy/nginx/alder.conf`, `deploy/systemd/alder-api.service`,
`deploy/systemd/alder-web.service`, `deploy/env.production`.

**Known problems in the kept files.** Found by reading them, not by running
them. Fix these when there is a server.

- `alder.conf` refers to TLS certificates that must exist before `nginx -t`
  passes.
- `alder.conf` serves `/favicon.ico` and `/icon.svg` from `public/`, where
  neither file exists (they are in `src/app/`).
- `alder.conf` proxies `/health`, but the backend route is `/api/v1/health`.
- `alder-api.service` runs `/usr/bin/python`. If packages are installed in
  `backend/.venv`, it must run that interpreter.
- `alder-web.service` is only needed if the frontend also moves to the VPS.
- There is no backup script for the database or uploaded media.
- With `deploy.sh` gone, `{{DOMAIN}}` in the templates has to be replaced by
  hand. If a new script is written, create the env file before initialising the
  database, or the backend falls back to SQLite.

**TBD**

- Where the backend runs until the VPS exists.
- VPS provider and operating system.
- Whether the frontend moves to the VPS or stays on Vercel.
