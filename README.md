# Alder Urban Development — Corporate Website

Bilingual (English / Arabic) corporate website for **Alder Urban
Development**, Saudi Arabia, with a staff admin panel.

- **Public site:** a cinematic homepage, sector pages, About, News, Careers,
  Contact and legal pages, in English (`/en`) and Arabic (`/ar`) (Next.js).
- **Admin panel:** `/admin`, for editing content, media, users and settings.
- **Backend:** a FastAPI service in `backend/` with sign-in, permissions, an
  audit log and versioned content blocks.

| Document | Content |
| --- | --- |
| [docs/progress.md](docs/progress.md) | Current state, known bugs, next steps |
| [docs/architecture.md](docs/architecture.md) | How the system works |
| [docs/requirements.md](docs/requirements.md) | What it must do, and open questions |
| [docs/decisions.md](docs/decisions.md) | Decisions, including hosting |
| [AGENTS.md](AGENTS.md) | Guide for coding agents |

> **Nothing in this repository is official brand.** The palette and logo are
> derived from the supplied logo artwork; typefaces are still placeholders.
> See [Design system](#4-design-system) and `public/brand/README.md`.

---

## 1. Requirements

| Tool | Version |
| --- | --- |
| Node.js | ≥ 20.9 (CI uses 22) |
| Python | 3.12 in CI; 3.11 also works |
| Git LFS | needed for the videos and images in `public/media/` |

## 2. Setup

### Frontend

```bash
npm ci
cp .env.example .env.local   # then adjust the values
npm run dev                  # http://localhost:3000 -> redirects to /en
```

The public site works without the backend: it shows built-in demo copy.

### Backend and admin panel

```bash
cd backend
python -m pip install -r requirements.txt
cp .env.example .env         # then adjust the values
python -m app.db.bootstrap init
python -m app.db.bootstrap create-user --email you@example.com --name "You" --role super_admin
python -m uvicorn app.main:app --reload --port 8000
```

Then sign in at `http://localhost:3000/admin`. The default database is a local
SQLite file. API docs are at `http://127.0.0.1:8000/api/v1/docs`.

To look at the admin UI without signing in, set
`NEXT_PUBLIC_ADMIN_DEV_MODE=true` in `.env.local`. It has no effect in a
production build.

### Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Turbopack dev server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint (eslint-config-next, core-web-vitals + TS) |
| `npm run typecheck` | `next typegen` + `tsc --noEmit` |
| `npm run verify` | Boots `next start` and checks routes and locales (**run after `build`**) |
| `npm run test:motion` | Browser tests of the public site. Needs a build and Google Chrome. Not part of `check` or CI. |
| `npm run measure` | Page speed on a simulated phone and desktop. Needs a build. Run it on its own. |
| `npm run check` | The full quality gate, below |

### Quality gate

```bash
npm run check
```

Runs lint, typecheck, backend tests, build and route checks, and stops at the
first failure. It needs the backend's Python packages (from `backend/.venv` if
that exists) but not a running backend. CI runs the same steps.

---

## 3. Architecture

```
Next.js 16 (App Router + Turbopack, Cache Components)
 ├─ i18n layer      next-intl v4: routing → proxy → navigation → request
 ├─ design system   Tailwind v4 CSS-first @theme tokens (logo-derived palette)
 ├─ animation layer GSAP + ScrollTrigger behind a guarded, reduced-motion API
 ├─ UI layer        semantic, reusable, logical-property components
 ├─ content layer   published content from the API, message JSON as fallback
 └─ admin UI        /admin, a client of the FastAPI backend

FastAPI (backend/) — auth, permissions, content, media, audit log, AI, stock
```

See [docs/architecture.md](docs/architecture.md) for the full picture.

### Folder structure

```
/
├── messages/              # en.json / ar.json — public site copy
├── public/
│   ├── brand/             # logo SVGs + provenance README
│   └── media/             # licensed footage and stills (Git LFS)
├── src/
│   ├── proxy.ts           # locale routing + /admin session guard
│   ├── i18n/              # locales, navigation wrappers, request config
│   ├── app/
│   │   ├── [locale]/      # public root layout, all public pages, localized 404
│   │   ├── admin/         # login + (panel) — separate root layouts
│   │   ├── api/           # revalidate webhook, login/logout proxies
│   │   ├── robots.ts      # /robots.txt
│   │   └── sitemap.ts     # /sitemap.xml
│   ├── components/
│   │   ├── admin/         # admin editors and navigation
│   │   ├── layout/        # Container, Section, SiteHeader, SiteFooter, SkipLink
│   │   ├── media/         # HeroMedia, HeroVideo, MotionPause
│   │   ├── motion/        # reusable effects: reveals, cursor, smooth scroll
│   │   ├── navigation/    # DesktopNav, MobileNav, LocaleSwitcher
│   │   ├── pages/         # parts of the About, News, Careers, Contact and legal pages
│   │   ├── sections/      # one folder per homepage section
│   │   ├── sectors/       # the sector page template and its parts
│   │   └── ui/            # Button, SectionHeader, Picture, Stat, Gallery, LogoMark
│   ├── lib/
│   │   ├── admin/         # admin API client, session, types
│   │   ├── api/           # public site reads from the backend
│   │   ├── config/site.ts # navigation, media slots, section ids
│   │   ├── content/       # published, then demo, then hidden
│   │   ├── demo/          # demo content
│   │   ├── fonts.ts       # font definitions
│   │   ├── motion/        # gsap, tokens, useScopedGsap, reduced-motion
│   │   └── seo/           # metadata + hreflang
│   └── styles/tokens.css  # design tokens
├── backend/
│   ├── app/               # FastAPI: api/, core/, db/, services/, ai/, ops/
│   ├── scripts/           # smoke_e2e.py — manual end-to-end test
│   └── tests/             # pytest
├── scripts/               # check.mjs, verify-routes.mjs, build-footage.mjs, brand-footage/
├── deploy/                # untested templates for a future VPS
└── docs/
```

### Key architectural decisions

1. **`app/[locale]/layout.tsx` *is* the public root layout.** There is
   deliberately no `app/layout.tsx` above it, so `locale` is a *root
   parameter*, readable via `next/root-params`, and `<html lang dir>` is
   correct per language. The admin panel has its own root layouts.
2. **`src/proxy.ts`, not `middleware.ts`.** Next.js 16 renamed the file
   convention; the file was verified against the bundled docs in
   `node_modules/next/dist/docs/`.
3. **Deterministic locale.** `localePrefix: "always"` +
   `localeDetection: false` + `localeCookie: false` means `/` → `/en` every
   time, no `Accept-Language` negotiation, no cookie, no cache variance.
4. **All public navigation goes through `@/i18n/navigation`.** Never import
   `next/link` directly on the public site — locale prefixing, locale
   switching and pathname preservation are handled in one place.
5. **`generateStaticParams` in the root layout** is required because the
   project runs with `cacheComponents: true` (a root parameter without a
   value fails the build).
6. **The animation layer is an opt-in dependency.** Components import
   `gsap` / `ScrollTrigger` / `useScopedGsap` from `src/lib/motion/*` only.
   That module owns plugin registration, context cleanup and the
   reduced-motion gate.
7. **Demo content behind one switch.** Gaps are filled from `src/lib/demo/`
   while `DEMO_CONTENT` is on; the footer says so and search engines are
   blocked. See [docs/decisions.md](docs/decisions.md).
8. **FastAPI is the only security boundary.** The checks in Next.js exist for
   convenience.

---

## 4. Design system

**Tokens live in exactly one file: `src/styles/tokens.css`.**

| Group | Tokens | Notes |
| --- | --- | --- |
| Ink ramp | `ink-950 … ink-100` | green-black → pale grey-green |
| Surfaces | `paper`, `paper-dim` | warm off-white, alternating section tint |
| Accent | `gold-600/500/400` | logo gold: 600 = text on paper (AA), 500 = mid, 400 = on dark |
| Section colours | `surface`, `fg`, `muted`, `line`, `accent` | follow the tone set by `Section` |
| Type | `--font-sans`, `--font-display`, `text-display … text-label` | fonts and line heights change for Arabic under `[dir="rtl"]` |
| Motion | `--ease-out-expo`, `--duration-fast/base/slow` | shared by CSS **and** GSAP |

### Provisional typography

| Role | Latin | Arabic |
| --- | --- | --- |
| Display | Cormorant Garamond | IBM Plex Sans Arabic |
| Text / UI | Manrope | IBM Plex Sans Arabic |

All three are loaded through `next/font/google` in
`src/lib/fonts.ts`. **Arabic never reuses the Latin display
face** — the whole stack is swapped under `html[dir="rtl"]`, so Arabic text
cannot silently fall back to a Latin serif mid-sentence.

### To swap in official brand assets

The palette and mark are **derived from the supplied logo artwork**, not yet
from official guidelines (provenance in `public/brand/README.md`).

1. Colours → edit `src/styles/tokens.css` — the only file with colour values.
2. Fonts → edit the three `next/font/google` definitions in
   `src/lib/fonts.ts`.
3. Logo → replace the SVGs in `public/brand/`; `LogoMark.tsx` needs no
   change while the file names match.

Nothing else hardcodes brand values.

---

## 5. Localization

| Concern | Implementation |
| --- | --- |
| Routes | `/en`, `/ar` — `src/i18n/routing.ts` |
| Root URL | `/` → **307** → `/en` (deterministic) |
| Direction | `<html lang dir>` set per locale; invalid locale → `notFound()` |
| Layout | logical properties everywhere (`ms-`/`me-`, `start-`/`end-`, `rtl:` variants) — **not** a mirrored English DOM |
| Copy | `messages/en.json`, `messages/ar.json`; hero, intro and sector copy is replaced by published content blocks when they exist |
| Language switch | real `<a>` links that keep the current pathname and swap only the prefix |
| SEO | per-locale `generateMetadata` + `alternates.languages` hreflang, and the sitemap |

Namespaces: `Nav`, `Meta`, `A11y`, `Home`, `Footer`, `NotFound`, `Journey`, `Demo`, `Gallery`, `Actions`, `SectorPages`, `Pages`.

Verified: `/ar` renders `dir="rtl"` with Arabic navigation and leaks no
English nav labels (`npm run verify`).

---

## 6. Animation setup

```ts
// The only sanctioned import path for GSAP in this codebase
import { gsap, ScrollTrigger } from "@/lib/motion/gsap";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";
import { usePrefersReducedMotion } from "@/lib/motion/reduced-motion";
```

- **`gsap.ts`** registers `ScrollTrigger` + `useGSAP` exactly once, guarded
  by `typeof window` so Server Components can import it safely.
- **`tokens.ts`** holds the shared durations, eases and media queries.
- **`useScopedGsap.ts`** is `useGSAP` with a guaranteed `gsap.context`
  revert on unmount / dependency change — this is what stops pinned and
  scrubbed sections from leaking when the locale changes.
- **`reduced-motion.ts`** exposes `usePrefersReducedMotion()` backed by
  `useSyncExternalStore` (no setState-in-effect).
- **Global CSS guard** in `tokens.css` collapses every transition and
  animation under `prefers-reduced-motion: reduce`, and disables smooth
  scrolling.
- **`drag.ts`** registers GSAP's drag plugins. Load it with `import()`, only
  when something draggable is near the screen.
- **The scroll film** is held with CSS `position: sticky` and the `film:` Tailwind
  variant, not ScrollTrigger's `pin`. Its height is set before JavaScript loads, so
  the page never jumps.
- **`src/styles/motion.css`** holds the hero entrance and the language
  cross-fade. The entrance is CSS so it starts at first paint, before JavaScript.
- **Lenis** (`SmoothScroll`) smooths wheel scrolling on desktop only.

The approved plan and its status: [docs/animation-plan.md](docs/animation-plan.md).

### Live sequences

| Where | Kind | Purpose |
| --- | --- | --- |
| `HeroScene` | CSS, at first paint | shutters part from a gold line, headline rises by letter (by word in Arabic), copy fades in |
| `useHeroExit` | scrub (`scrub: 0.6`, not pinned) | picture closes into a rounded window, headline words drift apart, copy fades out |
| `PointerGlow` | mouse, desktop only | gold light follows the cursor in the hero |
| `Reveal` | one-shot, then scrub | section headlines rise out of masks; pictures drift inside their frames |
| `JourneyFilm` | scroll, held on screen | six filmed shots, from the harvest to the hotel; each wipes over the last |
| `SectorList` | scrub | each food category: gold line, name slides in, picture opens, a bar of light crosses the row |
| `Gallery`, `CursorLabel` | scrub, time, drag | opens like a window, plays its clips once with a pause button, drag strip with buttons and arrow keys; "Drag" label beside the cursor |
| `SectorCards` | scrub, then one-shot | the three cards are dealt out of one stack; each picture plays a short shot |
| `ReadingLight` | scrub | the introduction turns from gold to ink word by word |
| `StationStory` | scroll | the station stays on screen and plays one shot per service |
| `NewsPress` | time | grey newsprint; a gold roller prints the colour, once |
| `HotelArrival` | scrub, time | two doors part, the lights come up, the clip plays once |
| `RoomStack` | scrub | room cards stack |
| `ValueRows`, `GroupChart` | scrub | About: gold lines draw under each value and between the businesses |
| `SectorHero` | CSS, then scrub | a sector or company page opens on its own footage; the picture sinks and darkens on the way out |
| `SectorServices` | scrub, then one-shot | pictures open towards their text, their shots play once, gold lines draw |
| `SectorProcess` | scrub | a road turns gold and lights each step it reaches |
| `NextSector` | scrub | a window onto the next sector or page opens to full width |
| `SectorsMenu`, `Questions` | CSS | the header panel unrolls; answers unfold |
| `ScrollProgress` | scroll | page progress under the header |
| `SiteHeader`, `MobileNav`, `DesktopNav` | scroll, click, hover | header hides on the way down; menu curtain; rolling link text |
| `FooterReveal` | scrub, then one-shot | footer uncovers from below; the large wordmark rises |
| `PageFade` | language switch | cross-fade between English and Arabic |

Rules every sequence follows: all scenes gate their `gsap.matchMedia()`
queries on `(prefers-reduced-motion: no-preference)` — a reduced-motion
user gets **no GSAP at all**, and the SSR HTML ships no hidden states, so
content is fully visible without JavaScript or with motion disabled. The
hero exit runs at about 40% strength below 768 px. ScrollTrigger positions are
re-measured once after `document.fonts.ready`. No scroll hijacking.

---

## 7. Responsive navigation

- Semantic `<header>` / `<nav aria-label>` + a skip link to `<main id="main">`.
- **Transparent over the hero → dark glass on scroll** (24 px threshold,
  passive scroll listener, CSS transition only). It slides away while
  scrolling down and returns on the way up, on focus and on section links.
  Pages without a dark hero pass `variant="solid"`.
- **Desktop (≥ 1280 px):** wordmark, primary nav with an inline-start
  underline that grows correctly in both directions, a Sectors panel with
  pictures (click, keyboard or pointing), language switch.
- **Below 1280 px:** full-screen overlay — focus moved in on open and
  restored on close, Tab trapped inside, `Escape` closes, body scroll
  locked, `aria-expanded` on the trigger, unmounted (not just hidden) while
  closed. Closes itself if the viewport crosses the breakpoint.
- Everything is laid out with logical properties, so RTL alignment comes
  from the document direction rather than manual mirroring.

---

## 8. Homepage

`src/app/[locale]/page.tsx` renders, in order:

| Section | Content source |
| --- | --- |
| Hero, introduction | Published content blocks, else `messages/*.json` |
| Figures | `src/lib/demo/` |
| Food supply chain, hospitality, fuel stations | Published content blocks, else `messages/*.json` and `src/lib/demo/` |
| Why Alder | `messages/*.json` |
| News, careers, contact | Published entries, else `src/lib/demo/` |

Section ids, navigation (`primaryNav`), the hero footage (`heroMedia`) and the
sector pictures are in `src/lib/config/site.ts`. Sources are recorded in
[`public/media/ASSET-LICENSES.md`](public/media/ASSET-LICENSES.md).

---

## 9. Admin panel

| Section | Path |
| --- | --- |
| Dashboard | `/admin` |
| Site settings | `/admin/settings` |
| Navigation, content blocks, media | `/admin/nav`, `/admin/content`, `/admin/media` |
| News, careers, contact, legal | `/admin/news`, `/admin/careers`, `/admin/contact`, `/admin/legal` |
| Users, audit log | `/admin/users`, `/admin/audit` |

The backend also has AI assist and a stock module. Stock has no UI yet.

AI assist needs a Groq API key, which can only be saved through the API for now.
See [docs/progress.md](docs/progress.md) for the current gaps.

---

## 10. Deployment

The frontend is set up for Vercel (`vercel.json`,
[docs/vercel-cicd.md](docs/vercel-cicd.md)). Where the backend will run is not
decided yet. See [docs/decisions.md](docs/decisions.md).

Set `NEXT_PUBLIC_SITE_URL`, `FASTAPI_URL`, `FASTAPI_INTERNAL_URL`,
`REVALIDATE_SECRET` and, once the real content is in, `DEMO_CONTENT=false` for the
frontend. Backend variables are listed in
`backend/.env.example`.

---

## 11. Known limitations

Bugs are tracked in [docs/progress.md](docs/progress.md). Other limits:

1. **Brand derived, not official.** Colours and logo are reconstructed from the
   supplied artwork; typefaces are placeholders.
2. **No contact form.** The Contact and role pages use email and phone links.
3. **Some admin content is not shown publicly:** navigation and site settings.
4. **`NEXT_PUBLIC_SITE_URL` unset → `http://localhost:3000`.** Set it before
   launch; no production domain is hardcoded.
5. **Fonts are fetched from Google Fonts at build time.** For offline builds,
   move to `next/font/local`.
6. **Arabic copy** needs a native-speaker review before launch.

---

## Out of scope (future milestones)

Hotel booking backend · payment gateway · food quotation backend · fuel station
database.
