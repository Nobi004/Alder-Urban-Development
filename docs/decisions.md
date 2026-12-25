# Decisions

## 2026-12-25 — 3D film drawn in the browser with three.js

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
- Only the 3D film is held on screen while it plays (first food and fuel, until the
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
