# Alder Urban Development — Corporate Website

Premium, bilingual (English / Arabic) corporate website for **Alder Urban
Development**, Saudi Arabia. This repository currently contains
**milestones 1 and 2**: project architecture, design system, localisation,
animation infrastructure, navigation shell, the homepage section skeleton,
a cinematic full-viewport hero, the editorial corporate introduction, and
the first GSAP ScrollTrigger sequence connecting them. The three sector
presentations are the next milestone.

> **Nothing in this repository is official brand.** The palette and logo are
> derived from the supplied logo artwork; typefaces are still placeholders.
> See [Design system](#4-design-system) and `public/brand/README.md`.

---

## 1. Requirements

| Tool | Version |
| --- | --- |
| Node.js | ≥ 20.9 (developed on 24.19) |
| npm | ≥ 11 |

## 2. Setup

```bash
npm install
cp .env.example .env.local   # then set NEXT_PUBLIC_SITE_URL for your environment
npm run dev                  # http://localhost:3000 -> redirects to /en
```

### Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Turbopack dev server |
| `npm run build` | Production build (prerenders `/en` and `/ar`) |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint (eslint-config-next, core-web-vitals + TS) |
| `npm run typecheck` | `next typegen` + `tsc --noEmit` |
| `npm run verify` | Boots `next start` and asserts route/locale behaviour (**run after `build`**) |

### Quality gate

```bash
npm run typecheck && npm run lint && npm run build && npm run verify
```

---

## 3. Architecture

```
Next.js 16 (App Router + Turbopack, Cache Components, static-first)
 ├─ i18n layer      next-intl v4: routing → proxy → navigation → request
 ├─ design system   Tailwind v4 CSS-first @theme tokens (logo-derived palette)
 ├─ animation layer GSAP + ScrollTrigger behind a guarded, reduced-motion API
 ├─ UI layer        semantic, reusable, logical-property components
 └─ content layer   typed config + message JSON — no fabricated company data
```

### Folder structure

```
/
├── messages/                      # en.json / ar.json — all user-facing copy
├── public/
│   ├── brand/                     # logo SVGs + provenance README
│   └── media/README.md            # where hero video / photography lands
├── scripts/
│   └── verify-routes.mjs          # route + locale assertions against `next start`
├── src/
│   ├── proxy.ts                   # next-intl locale middleware (Next 16 convention)
│   ├── i18n/
│   │   ├── routing.ts             # locales, prefix strategy, Locale type
│   │   ├── navigation.ts          # Link / useRouter / usePathname wrappers
│   │   └── request.ts             # locale via next/root-params + messages
│   ├── app/
│   │   ├── globals.css            # Tailwind + token import
│   │   ├── icon.svg/favicon.ico   # brand browser icon
│   │   └── [locale]/              # root layout lives here (see decision 1)
│   │       ├── layout.tsx         # <html lang dir>, fonts, header/main/footer
│   │       ├── page.tsx           # homepage = hero + section registry
│   │       └── not-found.tsx
│   ├── styles/tokens.css          # ALL design tokens (logo-derived palette)
│   ├── lib/
│   │   ├── config/site.ts         # typed nav + homepage section registry
│   │   ├── seo/metadata.ts        # per-locale metadata + hreflang
│   │   ├── motion/                # gsap, useScopedGsap, reduced-motion
│   │   └── utils/cn.ts
│   ├── components/
│   │   ├── layout/                # Container, Section, SiteHeader, SiteFooter, SkipLink
│   │   ├── media/                 # HeroMedia (slot + designed fallback), HeroVideo
│   │   ├── motion/                # LineReveal (masked line wrapper)
│   │   ├── navigation/            # DesktopNav, MobileNav, LocaleSwitcher
│   │   ├── sections/              # HomeHero/HeroScene, CorporateIntro/IntroScene, SectionShell
│   │   └── ui/                    # LogoMark (SVG mark), ScrollIndicator
│   └── types/                     # reserved for shared domain types
├── next.config.ts                 # next-intl plugin + Tailwind turbopack rule
├── tsconfig.json                  # strict, @/* → src/*
└── eslint.config.mjs
```

### Key architectural decisions

1. **`app/[locale]/layout.tsx` *is* the root layout.** There is deliberately
   no `app/layout.tsx` above it. Because `[locale]` is the top-most segment,
   `locale` becomes a *root parameter*, readable anywhere via
   `next/root-params`. That is what lets `<html lang dir>` be set correctly
   and lets `/en` + `/ar` be **fully prerendered** (verified in the build
   output: both routes show `○ Static`).
2. **`src/proxy.ts`, not `middleware.ts`.** Next.js 16 renamed the file
   convention; the file was verified against the bundled docs in
   `node_modules/next/dist/docs/`.
3. **Deterministic locale.** `localePrefix: "always"` +
   `localeDetection: false` + `localeCookie: false` means `/` → `/en` every
   time, no `Accept-Language` negotiation, no cookie, no cache variance.
4. **All navigation goes through `@/i18n/navigation`.** Never import
   `next/link` directly — locale prefixing, locale switching and pathname
   preservation are handled in one place.
5. **`generateStaticParams` in the root layout** is required because the
   project runs with `cacheComponents: true` (a root parameter without a
   value fails the build).
6. **The animation layer is an opt-in dependency.** Components import
   `gsap` / `ScrollTrigger` / `useScopedGsap` from `src/lib/motion/*` only.
   That module owns plugin registration, context cleanup and the
   reduced-motion gate.
7. **No company facts beyond the brief.** No address, phone, e-mail, news
   item, founding year or claim appears anywhere. The only dynamic value is
   the footer year, which is why `SiteFooter` carries `"use cache"` (Cache
   Components rejects an unstable `new Date()` during prerendering).

---

## 4. Design system

**Tokens live in exactly one file: `src/styles/tokens.css`.**

| Group | Tokens | Notes |
| --- | --- | --- |
| Ink ramp | `ink-950 … ink-100` | logo black → chrome-tuned pale grey |
| Surfaces | `paper`, `paper-dim` | warm off-white, alternating section tint |
| Accent | `gold-600/500/400` | logo gold: 600 = text on paper (AA), 500 = mid, 400 = on dark |
| Type | `--font-sans`, `--font-display` | swapped for Arabic under `[dir="rtl"]` |
| Motion | `--ease-out-expo`, `--duration-fast/base/slow` | shared by CSS **and** GSAP |

### Provisional typography

| Role | Latin | Arabic |
| --- | --- | --- |
| Display | Cormorant Garamond | IBM Plex Sans Arabic |
| Text / UI | Manrope | IBM Plex Sans Arabic |

All three are loaded through `next/font/google` in
`src/app/[locale]/layout.tsx`. **Arabic never reuses the Latin display
face** — the whole stack is swapped under `html[dir="rtl"]`, so Arabic text
cannot silently fall back to a Latin serif mid-sentence.

### To swap in official brand assets

The palette and mark are **derived from the supplied logo artwork**, not yet
from official guidelines (provenance in `public/brand/README.md`).

1. Colours → edit `src/styles/tokens.css` — the only file with colour values.
2. Fonts → edit the three `next/font/google` definitions in
   `src/app/[locale]/layout.tsx`.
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
| Copy | `messages/en.json`, `messages/ar.json` — single source, keyed namespaces |
| Language switch | real `<a>` links that keep the current pathname and swap only the prefix |
| SEO | per-locale `generateMetadata` + `alternates.languages` hreflang; next-intl also emits the `Link` response header |

Namespaces: `Nav`, `Meta`, `A11y`, `Home`, `Footer`.

Verified: `/ar` renders `dir="rtl"` with Arabic navigation and leaks no
English nav labels (`npm run verify`).

---

## 6. Animation setup

Infrastructure plus the first two live sequences (hero + introduction).

```ts
// The only sanctioned import path for GSAP in this codebase
import { gsap, ScrollTrigger } from "@/lib/motion/gsap";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";
import { usePrefersReducedMotion } from "@/lib/motion/reduced-motion";
```

- **`gsap.ts`** registers `ScrollTrigger` + `useGSAP` exactly once, guarded
  by `typeof window` so Server Components can import it safely.
- **`useScopedGsap.ts`** is `useGSAP` with a guaranteed `gsap.context`
  revert on unmount / dependency change — this is what stops pinned and
  scrubbed sections from leaking when the locale changes.
- **`reduced-motion.ts`** exposes `usePrefersReducedMotion()` backed by
  `useSyncExternalStore` (no setState-in-effect).
- **Global CSS guard** in `tokens.css` collapses every transition and
  animation under `prefers-reduced-motion: reduce`, and disables smooth
  scrolling.
- **Framer Motion** is reserved for UI micro-interactions (the mobile
  overlay); **GSAP** is reserved for scroll storytelling.

### Live sequences (milestone 2)

| Where | Kind | Purpose |
| --- | --- | --- |
| `HeroScene` | load timeline | eyebrow → masked headline lines → statement → subtitle → scroll cue |
| `HeroScene` | scrub (`scrub: 0.6`, **no pinning**) | media parallax + scale, content drift, line separation, scrim deepen, cue fade |
| `IntroScene` | one-shot on entry (`once: true`) | rule draw, masked headline, prose stagger, sector index rise |

Rules every sequence follows: both scenes gate their `gsap.matchMedia()`
queries on `(prefers-reduced-motion: no-preference)` — a reduced-motion
user gets **no GSAP at all**, and the SSR HTML ships no hidden states, so
content is fully visible without JavaScript or with motion disabled. The
hero splits `full` (≥ 768 px) from `light` (< 768 px), cutting parallax
distance and backdrop scale to ~40% on phones. ScrollTrigger positions are
re-measured once after `document.fonts.ready`. No scroll hijacking; the
only scrub spans the hero itself.

---

## 7. Responsive navigation

- Semantic `<header>` / `<nav aria-label>` + a skip link to `<main id="main">`.
- **Transparent over the hero → solid on scroll** (24 px threshold,
  passive scroll listener, CSS transition only — no GSAP for chrome).
  Pages without a dark hero pass `variant="solid"`.
- **Desktop (≥ 768 px):** wordmark, primary nav with an inline-start
  underline that grows correctly in both directions, language switch.
- **Mobile (< 768 px):** full-screen overlay — focus moved in on open and
  restored on close, Tab trapped inside, `Escape` closes, body scroll
  locked, `aria-expanded` on the trigger, unmounted (not just hidden) while
  closed. Closes itself if the viewport crosses the breakpoint.
- Everything is laid out with logical properties, so RTL alignment comes
  from the document direction rather than manual mirroring.

---

## 8. Homepage section architecture

Declared once in `src/lib/config/site.ts`:

```ts
type SectionId =
  | "hero" | "intro" | "food-supply-chain" | "hospitality"
  | "fuel-stations" | "highlights" | "news" | "contact";
```

`src/app/[locale]/page.tsx` renders `HomeHero`, then the registry in
order. The `intro` entry resolves to `CorporateIntro` — a real editorial
spread (section index + rule, two-column statement/prose, three-cell
hairline sector index linking to `#food-supply-chain`, `#hospitality`,
`#fuel-stations`). Every other entry still renders a `SectionShell` with
the correct landmark, anchor id, heading hierarchy, editorial index and
rhythm, **stating that its content arrives in the next milestone.** No
lorem ipsum, no stock cards, no invented news.

### Hero media slot

`heroMedia` in `src/lib/config/site.ts` is the single switch for the
hero's media layer (currently `null`):

```ts
{ kind: "image", src, alt, width, height }   // → next/image, priority
{ kind: "video", src, poster }               // → muted loop, no autoplay under reduced motion
null                                         // → designed fallback atmosphere
```

The fallback is an abstract architectural composition (two-rhythm grid,
direction-aware gold light pool and shaft, vignette, film grain) built
from gradients — deliberately non-photographic, so it can never be
mistaken for Alder-owned imagery. `--hero-glow-x` / `--hero-shaft` mirror
under `html[dir="rtl"]`, so the composition re-frames for Arabic.

---

## 9. Known limitations

1. **Brand derived, not official.** Colours and the logo are reconstructed
   from the supplied artwork; typefaces remain placeholders. None of it is
   authoritative brand-guideline output yet.
2. **Partial content.** Navigation, metadata, hero copy and the corporate
   introduction exist. Sector presentations, news and contact details do
   not — their shells say so explicitly.
3. **No media.** `heroMedia` is `null`, so the hero renders its designed
   CSS fallback; `public/media/` is empty by design. No stock imagery is
   presented as Alder-owned.
4. **Nav links are in-page anchors.** They point at homepage sections;
   sector pages become real routes later by editing `primaryNav` only.
5. **No localized 404 page.** Unknown routes return Next's default 404
   rather than a translated one (needs a `[...rest]` catch-all route).
6. **`NEXT_PUBLIC_SITE_URL` unset → `http://localhost:3000`.** Must be set
   before launch; no production domain is hardcoded.
7. **`eslint-config-next` ships plugins whose peer range caps at ESLint 9**
   while the scaffold installs ESLint 10. npm reports ERESOLVE warnings
   (overridden); `npm run lint` currently passes clean. Pin ESLint to `^9`
   if a plugin-level failure ever appears.
8. **Fonts are fetched from Google Fonts at build time.** For fully
   offline/air-gapped builds, move to `next/font/local`.
9. **Hero video path is untested with a real file.** `HeroVideo` is wired
   and typechecks, but no approved asset exists to exercise it; the poster
   + `preload="none"` behaviour is verified only by code review.
10. **AR hero headline carries no full stops** (Arabic typography
    convention) while the EN headline does — intentional, but worth a
    native-speaker review before launch.

---

## 10. Recommended next implementation task

**The three sector presentations** (`food-supply-chain`, `hospitality`,
`fuel-stations`).

Scope: replace each `SectionShell` placeholder with a real section built
on the now-proven patterns — `Section` + `Container` + editorial index,
`LineReveal` typography, `useScopedGsap` sequences gated on
`(prefers-reduced-motion: no-preference)`, and content sourced only from
`messages/*.json` + typed config (no fabricated properties, statistics,
locations or partnerships). Approved photography, when it lands in
`public/media/`, slots into `heroMedia` and any section media slots with
no component changes.

---

## Out of scope (future milestones)

Hotel booking backend · payment gateway · food quotation backend · admin
dashboard · fuel station database. The `[locale]` route structure, the typed
config layer and the isolated animation lib are the seams those plug into —
none of them require rebuilding the frontend.
