# Alder Urban Development — Screen-by-Screen Video & Motion Plan

> **Partly replaced on 2026-12-25** by [animation-plan.md](animation-plan.md).
> The 3D film is held on screen while it plays. See [decisions.md](decisions.md).

> **Status:** design spec · **Date:** 16 December 2026 · **Scope:** the homepage
> cinematic sequence on `/en` and `/ar`.
>
> **Companions:** [`site-architecture-plan.md`](./site-architecture-plan.md) ·
> [`competitor-audit-pran-foods.md`](./competitor-audit-pran-foods.md)

---

## How to read this document

Every screen below is **one full viewport** — `100svh`, the state a visitor sees
when the page stops moving. Each screen has three parts:

| Part | Means |
| --- | --- |
| **Purpose** | *Why this screen exists* — the single idea it must land |
| **On screen** | *What is visible*, layer by layer, back to front — media, scrims, type, chrome |
| **Performance** | *How it moves* — the exact GSAP timeline: what animates, from what, to what, over how long, on which trigger |

Transitions between screens are specified separately in **Part C**, because in
this build a transition can be *time-driven* (an entrance that plays once) or
*scroll-driven* (a scrub that reverses).

**Screen IDs:** `S0`–`S11`. **Transition IDs:** `T1`–`T7`. Component and file
references are real — they point at the current codebase.

---

# Part A — Principles

## A1. The five rules every screen obeys

1. **One idea per screen.** If a screen needs two headlines, it is two screens.
2. **SSR ships the finished frame.** Hidden states are applied by GSAP in a
   layout effect, never by CSS. If JS fails, is slow, or is skipped, the content
   is already visible. This is the codebase's founding motion rule
   (`HeroScene.tsx` §Motion contract).
3. **No pinning, no scroll hijacking.** The page scrolls exactly as the OS
   expects. Scenes respond to scroll; they never seize it.
4. **Reduced motion = no GSAP at all.** Not a degraded version — *none*. Every
   `gsap.matchMedia()` query requires
   `(prefers-reduced-motion: no-preference)`, so the callback never runs. What
   remains is a set of composed static frames (Part E).
5. **RTL is a re-frame, not a mirror.** Gold light pools, rules, and origin
   points flip via `--hero-glow-x`, `origin-left`/`rtl:origin-right`, and
   logical properties. Nothing is hand-mirrored in JS.

## A2. Timing vocabulary

Shared tokens from `src/styles/tokens.css` — used by CSS *and* GSAP so the two
never disagree:

| Token | Value | Use |
| --- | --- | --- |
| `--ease-out-expo` | `cubic-bezier(0.16, 1, 0.3, 1)` | Default ease — fast attack, long settle |
| `--duration-fast` | 150 ms | Hover/state changes |
| `--duration-base` | 300 ms | Panel and colour transitions |
| `--duration-slow` | 600 ms | Large reveals |

GSAP-side equivalents used below:

| Ease | Character | Where |
| --- | --- | --- |
| `expo.out` | Arrives hard, settles long | All **entrance** timelines |
| `none` (linear) | Directly bound to scroll | All **scrub** timelines |

**Rule:** entrances use `expo.out`; scrubs use `none`. Never mix.

## A3. Depth scaling — `depth`

`HeroScene.tsx` splits desktop from mobile:

```
full  : (min-width: 768px)  and (prefers-reduced-motion: no-preference)  → depth = 1
light : (max-width: 767px)  and (prefers-reduced-motion: no-preference)  → depth = 0.4
```

Every parallax distance and scale multiplier in the hero is multiplied by
`depth`. On a phone the background still drifts — at 40% — so the compositor is
never asked to transform a full-screen layer at 60 fps for a subtle effect.

## A4. The layer stack

Every dark screen composites the same four layers, back to front. This is what
makes the whole page read as one continuous piece of film rather than eight
sections:

```
1  footage / poster          (object-cover, full bleed)
2  scene tint                rgba() wash — per-scene grade
3  vignette                  radial-gradient, pulls eye to centre, guarantees text contrast
4  gold thread               radial-gradient at var(--hero-glow-x, 18%) — direction-aware
```

Plus, on the hero only:

```
+  top scrim     h-44, ink-950/85 → transparent      (keeps fixed nav legible)
+  bottom scrim  ink-950/60 → transparent, opacity .45 → 1   (deepens as hero leaves)
+  film grain    opacity .16, mix-blend-overlay
```

---

# Part B — The screen sequence

---

## S0 · First frame — the poster

| | |
| --- | --- |
| **Route** | `/en` · `/ar` |
| **Component** | `HeroMedia.tsx` → `HeroVideo.tsx` |
| **Trigger** | HTML paint, before any JS |

### Purpose
Prove instantly that this is a real company with real production values —
before a single byte of animation runs. The first frame *is* the brand.

### On screen

| Layer | Content |
| :---: | --- |
| 1 | `hero-poster.jpg` — the frozen key frame of `hero.mp4` |
| 2 | Designed fallback atmosphere if no media: two-rhythm grid, gold light pool + shaft, vignette, film grain — **deliberately non-photographic**, so it can never be mistaken for Alder-owned imagery |
| 3 | Full hero type, **already at final position and full opacity** (SSR output) |
| 4 | Chrome: header (transparent over hero), skip link |

**Type at S0:** eyebrow `Saudi Arabia` · H1 `Food.` / `Hospitality.` / `Fuel.` ·
statement `One group. Three business areas.` · subtitle
`Food Supply Chain · Hospitality · Fuel Stations` · scroll cue.

### Performance
**None — by design.** S0 is a static composition. The entrance (`T1`) begins
only once the client bundle has hydrated and GSAP has claimed the elements.

### Reduced motion
Identical to the normal S0. No divergence.

---

## S1 · Hero — entrance

| | |
| --- | --- |
| **Route** | `/en` · `/ar` |
| **Component** | `HeroScene.tsx` — timeline 1 |
| **Trigger** | Mount (no ScrollTrigger — a plain timeline) |
| **Total duration** | ≈ 2.4 s |

### Purpose
Land all four pieces of information — *where*, *what*, *how many*, *what next* —
in a single confident sweep, and teach the visitor the page's rhythm: type
arrives in masked lines, media holds still.

### On screen
Identical composition to S0; only opacity and position change. Nothing is
added or removed.

### Performance — exact timeline

Defaults: `ease: "expo.out"`. Positions are relative offsets on one timeline.

| # | Element | From | To | Duration | Starts |
| :---: | --- | --- | --- | :---: | ---: |
| 1 | `[data-hero-eyebrow]` | `autoAlpha 0, y 18` | rest | **0.70 s** | `0` |
| 2 | `[data-line]` ×3 | `yPercent 120` (below mask) | `yPercent 0` | **1.15 s** | `−0.45` |
| | *stagger* | | | **0.09 s** | |
| 3 | `[data-hero-statement]` | `autoAlpha 0, y 16` | rest | **0.85 s** | `−0.68` |
| 4 | `[data-hero-sub]` | `autoAlpha 0, y 14` | rest | **0.85 s** | `−0.78` |
| 5 | `[data-hero-indicator]` | `autoAlpha 0` | `1` | **0.90 s** | `−0.55` |

**Why line 2 targets `[data-line]` and not the wrapper:** the mask wrappers
(`[data-line-wrap]`) belong to the *scrub* in `T2`. Targeting the inner line
here means entrance and scrub can never fight over the same property.

**Why `from()` not `to()`:** `from()` renders its start state inside a layout
effect — before the browser paints. There is never a flash of finished copy,
and because GSAP (not CSS) owns the start state, a skipped script leaves the
copy visible rather than invisible.

**Result at S1 ≈ 2.4 s:** full hero, fully legible, scroll cue breathing.

### Reduced motion
Timeline never created. S1 = S0. Copy is visible immediately.

### Mobile (`depth = 0.4`)
Identical choreography — this timeline has no parallax, so there is nothing to
scale down. Same durations, same stagger.

---

## S2 · Hero — departure (scrubbed)

| | |
| --- | --- |
| **Route** | `/en` · `/ar` |
| **Component** | `HeroScene.tsx` — timeline 2 |
| **Trigger** | `start: "top top"` → `end: "bottom top"`, **`scrub: 0.6`** |
| **Behaviour** | Fully reversible — scrolling back up plays it backwards |

### Purpose
Separate the hero's three headline planes so `Food. / Hospitality. / Fuel.` stops
reading as one block and starts reading as three layers — the visual argument
that these are three distinct businesses. Simultaneously darken the base so the
hand-off to the introduction always lands on a dark surface.

### On screen
Same elements as S1, but progressively: media drifting and enlarging, type
lifting and fanning, bottom scrim closing, scroll cue disappearing.

### Performance — exact timeline

Defaults: `ease: "none"` (scroll-bound, no easing of its own).

| # | Element | From | To | Notes |
| :---: | --- | --- | --- | --- |
| 1 | `[data-hero-media]` | `yPercent 0, scale 1` | `yPercent 14 × depth`, `scale 1 + 0.06 × depth` | Parallax — background is "further away" than the type |
| 2 | `[data-hero-content]` | `yPercent 0` | `yPercent −11 × depth` | Type lifts against the media |
| 3 | `[data-line-wrap]` ×3 | `yPercent 0` | `yPercent −(6 + index × 7) × depth` | **The fan.** Line 1 → −6, line 2 → −13, line 3 → −20 |
| | *stagger* | | **0.02 s** | Tight — the fan should feel simultaneous, not cascaded |
| 4 | `[data-hero-scrim-bottom]` | `opacity .45` | `opacity 1` | Guarantees the intro lands on ink |
| 5 | `[data-hero-indicator-wrap]` | `autoAlpha 1` | `0` | Scroll cue retires once scrolling has begun |

**Two deliberate constraints:**

- **Targets the mask wrappers, never `[data-line]`** — so the fan cannot fight
  the entrance.
- **Queries are scoped to the hero section** (`useScopedGsap({ scope: rootRef })`)
  — so the introduction's own line masks are never picked up by the hero scrub.

**`scrub: 0.6`** adds 600 ms of inertia: the media lags the scrollbar slightly,
which reads as weight. Higher values feel sludgy; lower feel twitchy.

### Reduced motion
Never created. The hero simply scrolls away as static content, and the intro
begins on a dark surface anyway because `bg-ink-950` is the hero's own
background — the scrim is an enhancement, not a dependency.

### Mobile (`depth = 0.4`)
Media drifts `5.6%` instead of `14%`, scales to `1.024` instead of `1.06`,
content lifts `4.4%` instead of `11%`, fan distances are 40%. Everything still
reads; nothing makes a phone composite a heavy transform.

---

## S3 · Corporate introduction — index `01`

| | |
| --- | --- |
| **Route** | `/en` · `/ar` |
| **Component** | `IntroScene.tsx` inside `CorporateIntro.tsx` |
| **Trigger** | `start: "top 70%"`, **`once: true`** |
| **Surface** | `bg-paper-dim` — the page's first light screen |
| **Total duration** | ≈ 1.9 s from trigger |

### Purpose
The one screen that must survive a screenshot. Answer the visitor's real
question — *what is this group?* — as an editorial spread, not a marketing
block, and index the three business areas as a pure typographic directory.

### On screen

| Region | Content |
| :---: | --- |
| **Header row** | Index `01` (gold-600) + hairline rule running to the inline end |
| **Left column** (6/12) | Eyebrow `Corporate Introduction` · H2 `A diversified group,` / `three business areas.` |
| **Right column** (5/12, start 8) | Lead paragraph · body paragraph — set in ink-700 / ink-500 |
| **Below** | Label `Business areas` · three-cell hairline grid: `Food Supply Chain` `Hospitality` `Fuel Stations`, each with a `01/02/03` index and an `ArrowUpRight` |
| **Chrome** | Header switches transparent → solid (24 px threshold) |

**RTL:** the grid is logical (`lg:grid-cols-12` with `lg:col-start-8`), so the
lead sits at the inline end in Arabic automatically. The rule uses
`origin-left` → `rtl:origin-right`.

### Performance — exact timeline

Defaults: `ease: "expo.out"`.

| # | Element | From | Duration | Starts |
| :---: | --- | --- | :---: | ---: |
| 1 | `[data-intro-rule]` | `scaleX 0` (origin at the index) | **1.10 s** | `0` |
| 2 | `[data-intro-index]` | `autoAlpha 0, y 12` | 0.70 s | `0.05` |
| 3 | `[data-intro-label]` | `autoAlpha 0, y 14` | 0.70 s | `0.15` |
| 4 | `[data-line]` ×2 | `yPercent 118` | **1.00 s** | `0.22` |
| | *stagger* | | **0.09 s** | |
| 5 | `[data-intro-lead]` | `autoAlpha 0, y 22` | 0.90 s | `0.35` |
| 6 | `[data-intro-body]` | `autoAlpha 0, y 18` | 0.90 s | `0.50` |
| 7 | `[data-intro-index-label]` | `autoAlpha 0, y 12` | 0.70 s | `0.55` |
| 8 | `[data-intro-item]` ×3 | `autoAlpha 0, y 26` | 0.85 s | `0.65` |
| | *stagger* | | **0.07 s** | |

**`once: true`** — the introduction reveals exactly one time. Scrolling back up
does not replay it; the content simply sits there, complete. This is what keeps
a long page from feeling like a slot machine.

**The rule draws first.** It is the section's horizon line: before any word
appears, the page has drawn the line the words will hang from.

### Reduced motion
Never created. `bg-paper-dim` composition is already a finished layout.

### Mobile
Identical choreography. The two-column spread stacks; there is no parallax, no
scale, no pinning — so the "mobile is already the light version" claim in the
component doc holds.

---

## S4 · Food supply chain — the stage dwell — index `02`

| | |
| --- | --- |
| **Route** | `/en` · `/ar` |
| **Component** | `SectorScene.tsx` (stage) + `SceneMedia.tsx` |
| **Trigger** | `start: "top bottom"` → `end: "top top"`, `scrub: true` |
| **Dwell runway** | **`65svh`** transparent spacer below the stage |

### Purpose
Give the footage a **full-screen moment of its own**, before a single word of
copy arrives. This is the screen that makes the site feel like a film rather
than a brochure — and it is where the sector's *physical reality* is
established: this is what moving food actually looks like.

### On screen

| Layer | Content |
| :---: | --- |
| 1 | `scene-food.mp4` (or `.webm` VP9, or `-720.mp4` on mobile) — **poster paints first**, source is not attached until the section is within `rootMargin: 150%` |
| 2 | Tint `rgba(18, 13, 7, 0.40)` — warm, food-graded |
| 3 | Vignette `radial-gradient(122% 100% at 50% 42%, transparent 38%, rgba(0,0,0,.68) 100%)` |
| 4 | Gold thread at `var(--hero-glow-x, 18%) 4%` |
| 5 | **Nothing else.** No type. No index. No chip. |
| — | `position: sticky; top: 0; height: 100svh` — `svh` so a mobile URL bar never crops it |

### Performance

| Phase | Element | From → To | Trigger |
| --- | --- | --- | --- |
| **Entry** | stage | `opacity 0 → 1` | `top bottom → top top`, `scrub: true`, `ease: none` |
| **Dwell** | — | stage pinned by CSS `sticky`, fully opaque, video playing | the `65svh` spacer |
| **Exit** | stage | `opacity 1 → 0` | `bottom bottom → bottom top`, `scrub: true`, `immediateRender: false` |

**Video playback rules (`SceneMedia.tsx`):**

| Rule | Mechanism |
| --- | --- |
| Don't download until needed | `IntersectionObserver`, `rootMargin: 150% 0px` — assigns `src` then `load()` |
| Only one video decodes at a time | Second `IntersectionObserver` with `rootMargin: -45% 0px -45% 0px` — plays only while crossing the viewport **centre band**; pauses otherwise |
| Format ladder | mobile → `srcMobile` · VP9-capable → `srcWebm` · else → `src` |
| Reduced motion | **No source is ever attached.** Poster remains a static still |
| Attributes | `muted loop playsInline preload="none" tabIndex={-1} aria-hidden` |

**Why `65svh` of dwell:** the panel must stay below the fold for the first
stretch of scroll. Without it, the copy arrives before the footage has been
seen, and the scene collapses into a normal section with a background video.

### Reduced motion
`matchMedia` never runs → stage renders at `opacity 1` with the poster. The
dwell spacer still exists, so the composition is unchanged; only the fade and
the video are absent.

---

## S5 · Food supply chain — the editorial panel

| | |
| --- | --- |
| **Route** | `/en` · `/ar` |
| **Component** | `SectorScene.tsx` (panel) + `HomeScenes.tsx` (server half) |
| **Trigger (entry)** | `start: "top bottom"` → `end: "top 55%"`, `scrub: true` |
| **Surface** | `bg-ink-950/92` + `backdrop-blur-[2px]` — translucent so footage stays faintly visible behind the copy |

### Purpose
Convert the atmosphere into a proposition. Answer: *what does this sector
actually do, for whom, in what categories?* — and hand the visitor a gallery
that proves it.

### On screen

| Region | Content |
| :---: | --- |
| **Left (6/12)** | Index `02` + hairline rule · **demo chip** ⚠️ · H2 `From source` / `to table.` · lead · body |
| **Right (5/12, start 8)** | Label `Sample categories` ⚠️ · 4 rows: `Fresh Produce` · `Chilled & Frozen` · `Dry Goods` · `Distribution & Logistics`, each with a one-line blurb, divided by `divide-y` |
| **Below (7/12)** | `Gallery` — 3 stills, prev/next controls, `Image 1 of 3` status |
| **Media behind** | Stage still sticky and visible at 8% transparency through the panel |

⚠️ **Everything marked ⚠️ is demo content and must be replaced before launch**
(see the architecture plan, phase M7). The `DemoLabel` chip reading
*"Concept Preview — Illustrative Demo Content"* is a launch blocker.

### Performance

| Element | From → To | Trigger |
| --- | --- | --- |
| panel | `opacity 0 → 1` | `top bottom → top 55%`, `scrub: true`, `ease: none` |

**Note the asymmetry:** the *stage* finishes entering at `top top`; the *panel*
finishes at `top 55%`. The panel therefore resolves **after** the footage — the
sequence is image first, argument second.

**Inside the panel there is no timeline.** The gallery and lists are static
content inside a scrubbed container. This is deliberate: a scroll-scrubbed
container that also self-animates its children produces jitter, because the
children's progress and the container's progress are two different clocks.

**Exit:** `fadeOut(panel)` — `opacity 1 → 0`, `bottom bottom → bottom top`,
`scrub: true`, `immediateRender: false`.

> `immediateRender: false` is load-bearing. Without it the exit tween would
> render `opacity: 0` on mount and the panel would start invisible.

### Reduced motion
Panel renders at full opacity over a static poster. Everything readable.

---

## S6 · Hospitality — index `03`

| | |
| --- | --- |
| **Route** | `/en` · `/ar` |
| **Component** | `SectorScene` + `SceneMedia` + `HomeScenes` |
| **Triggers** | identical to S4/S5 — `top bottom → top top` (stage), `top bottom → top 55%` (panel), `bottom bottom → bottom top` (exit) |

### Purpose
Shift the register from *logistics* to *arrival*. The footage must feel
interior, warm, human — the opposite temperature of the food scene, so the
cross-dissolve in `T4` reads as a genuine change of subject.

### On screen

| Region | Content |
| :---: | --- |
| **Media** | `scene-hospitality.mp4` · tint `rgba(16, 12, 7, 0.38)` · same vignette + gold thread |
| **Left (6/12)** | Index `03` · demo chip ⚠️ · H2 `Arrival, lobby,` / `and the quiet details.` · lead · body · label `Sample amenities` ⚠️ · **tag row**: `Wi-Fi` `Breakfast` `Parking` `Fitness room` `Concierge` `Room service` — bordered uppercase pills |
| **Right (5/12)** | Label `Sample rooms` ⚠️ · 3 rows: `Deluxe King` · `Double Deluxe` · `Executive Suite` |
| **Below (7/12)** | `Gallery` — 4 stills |

### Performance
**Identical structure to S4/S5.** This is the point: the three sector scenes
share one motion signature, so the visitor learns the pattern by the second
scene and can devote attention to content instead of to decoding the
interaction.

The only per-scene variables are `tint` and footage.

⚠️ Demo chip, sample rooms, sample amenities and sample gallery — all M7
removals.

### Reduced motion / Mobile
As S4/S5.

---

## S7 · Fuel stations — index `04`

| | |
| --- | --- |
| **Route** | `/en` · `/ar` |
| **Component** | `SectorScene` + `SceneMedia` + `HomeScenes` |
| **Triggers** | identical |

### Purpose
Close the sector triptych with the most *exterior* subject — night forecourt,
wayfinding, road. It also carries the only bulleted list of the three, which
gives the final scene a different rhythm before the page settles into bands.

### On screen

| Region | Content |
| :---: | --- |
| **Media** | `scene-fuel.mp4` · tint `rgba(10, 11, 14, 0.42)` — coolest grade of the three |
| **Left (6/12)** | Index `04` · demo chip ⚠️ · H2 `Fuel, retail,` / `and the road ahead.` · lead · body |
| **Right (5/12)** | Label `Sample services` ⚠️ · 3 rows: `Fuel Services` · `Convenience Retail` · `Vehicle Services` |
| **Right, below** | Label `Station experience preview` ⚠️ · **3 gold-dot bullets**: forecourt layout · lighting after dark · signage flow |
| **No gallery** | Deliberate — the third scene is leaner, so the page accelerates into the bands |

### Performance
Identical to S4/S5, with one content-driven difference: the gold-dot bullets
(`size-1 rounded-full bg-gold-400`) are static children of a scrubbed panel —
they are the visual echo of the gold thread in the media layer, which ties the
list back to the footage.

⚠️ All copy on this screen is demo content.

### Reduced motion / Mobile
As S4/S5.

---

## S8 · Highlights band — index `05`

| | |
| --- | --- |
| **Route** | `/en` · `/ar` |
| **Component** | `HomeBands.tsx` → `HighlightsBand` |
| **Trigger** | `start: "top 78%"`, **`once: true`** |
| **Surface** | `bg-ink-950` with `border-t border-white/10` |

### Purpose
The **recap**. After three full-screen scenes the visitor has seen a lot; this
screen compresses all three sectors into three lines so the group proposition
— *one group, three business areas* — is restated in a single glance.

### On screen

| Region | Content |
| :---: | --- |
| **Header row** | Index `05` (gold-400) + hairline rule `origin-left` |
| **Left (6/12)** | H2 `Three sectors,` / `one group.` |
| **Right (5/12, start 8)** | Body paragraph |
| **Below** | **3-cell hairline grid**: food line · hospitality line · fuel line |

**Why it stays dark:** after three video scenes the page must not jump back to
paper — the bands extend the cinematic field. The light screen (`S3`) happens
once, early; everything after it is ink.

### Performance — exact timeline

Defaults: `ease: "expo.out"`.

| # | Element | From | Duration | Starts |
| :---: | --- | --- | :---: | ---: |
| 1 | `[data-band-rule]` | `scaleX 0` | 1.00 s | `0` |
| 2 | `[data-band-index]` | `autoAlpha 0, y 10` | 0.60 s | `0.05` |
| 3 | `[data-line]` ×2 | `yPercent 118` | 0.90 s | `0.15` |
| | *stagger* | | **0.08 s** | |
| 4 | `[data-band-body]` | `autoAlpha 0, y 16` | 0.80 s | `0.30` |
| 5 | `[data-band-item]` ×3 | `autoAlpha 0, y 18` | 0.70 s | `0.40` |
| | *stagger* | | **0.06 s** | |

**Note it is faster than `S3`** (1.0 s rule vs 1.1 s; 0.9 s lines vs 1.0 s).
Bands are secondary — they should feel brisker than the editorial spread.

### Reduced motion / Mobile
Never created; static dark composition.

---

## S9 · News band — index `06`

| | |
| --- | --- |
| **Route** | `/en` · `/ar` |
| **Component** | `HomeBands.tsx` → `NewsBand` |
| **Trigger** | `start: "top 78%"`, `once: true` |

### Purpose
Signal that the group is *current* — not a static brochure. Even before any
article exists, the screen reserves a credible, dated newsroom position.

### On screen

| Region | Content |
| :---: | --- |
| **Header row** | Index `06` + rule |
| **Left (6/12)** | H2 `Announcements will` / `appear here.` |
| **Right (5/12, start 8)** | Body: *"This space is reserved for Alder news and press notes. Nothing is published yet."* |
| **No item grid** | `lines` prop is omitted for news — honest emptiness beats fake cards |

### Performance
**Byte-for-byte identical to S8** — same `EditorialBand` shell, same five-step
timeline. Two bands that behave identically read as a pair; two bands that
behaved differently would read as an accident.

### ⚠️ Content gate
This screen is honest today but empty tomorrow's problem. The architecture plan
requires **6–10 seed articles** at launch (phase M7). Until then the copy above
is correct and should not be replaced with placeholder headlines.

### Reduced motion / Mobile
Never created.

---

## S10 · Contact closing — the finale

| | |
| --- | --- |
| **Route** | `/en` · `/ar` |
| **Component** | `HomeBands.tsx` → `ContactClosing` |
| **Trigger** | `start: "top 72%"`, **`once: true`** |
| **Surface** | `bg-ink-950`, `py-28 md:py-40` — the tallest padding on the page |

### Purpose
End where the page began: **gold light on ink.** Oversized type, no form, no
noise — a single invitation. The gold pool behind it is the *same geometry* as
the hero's, which makes the page a closed loop rather than a scroll that just
stops.

### On screen

| Layer | Content |
| :---: | --- |
| 1 | **Gold light pool** — `radial-gradient(120% 90% at var(--hero-glow-x, 18%) 100%, rgba(216,165,49,.20) 0%, rgba(216,165,49,.06) 34%, transparent 62%)` — **bottom-anchored**, mirroring the hero's top-anchored shaft |
| 2 | **Vignette** — `radial-gradient(125% 100% at 50% 55%, transparent 42%, rgba(0,0,0,.6) 100%)` |
| 3 | H2 `Let's build` / `what's next.` at `clamp(2.4rem, 6vw, 5rem)` — the largest type after the hero |
| 4 | Body — sector list |
| 5 | Note — *"Direct contact channels will be published on this page."* |

**RTL:** `--hero-glow-x` mirrors under `html[dir="rtl"]`, so the pool moves to
the opposite corner and the composition re-frames instead of being mirrored.

### Performance — exact timeline

Defaults: `ease: "expo.out"`.

| # | Element | From | Duration | Starts |
| :---: | --- | --- | :---: | ---: |
| 1 | `[data-line]` ×2 | `yPercent 118` | **1.05 s** | `0` |
| | *stagger* | | **0.10 s** | |
| 2 | `[data-contact-body]` | `autoAlpha 0, y 18` | 0.90 s | `0.30` |
| 3 | `[data-contact-note]` | `autoAlpha 0, y 14` | 0.80 s | `0.45` |

**The headline leads here** — no rule, no index. On every other screen the rule
draws first; on the finale the words arrive first. That inversion is what makes
the last screen feel like an ending rather than one more section.

### Reduced motion / Mobile
Never created; the gold pool is a static CSS gradient, so the finale is fully
composed without JS.

---

## S11 · Footer

| | |
| --- | --- |
| **Component** | `SiteFooter.tsx` — carries `"use cache"` (Cache Components rejects an unstable `new Date()` during prerendering) |

### On screen
Four-column nav (Sectors · Company · Resources · Legal) · address block ·
phone · e-mail · locale switch · `© {year} Alder Urban Development. All rights
reserved.` · sector line.

### Performance
**None.** The footer does not animate. It is the one place on the page where
stillness is the correct choice — motion after the finale would undercut it.

### Note
Footer content expands in line with the architecture plan §5.3 (four columns,
departmental contacts, locale switch).

---

# Part C — Transitions

| ID | From → To | Kind | Mechanism |
| :---: | --- | --- | --- |
| **T1** | S0 → S1 | **Time** | Hero entrance timeline, plays once on mount, ≈2.4 s |
| **T2** | S1 → S2 | **Scroll** | Hero scrub, `start: top top`, `end: bottom top`, `scrub: 0.6`, reversible |
| **T3** | S2 → S3 | **Scroll + time** | Scrub releases into the intro's `once: true` timeline at `top 70%`. Surfaces change ink → `paper-dim`; the bottom scrim ensures the change happens against dark |
| **T4** | S4 → S5 | **Scroll** | Panel resolves `top bottom → top 55%` while the stage holds at `top top`. Image first, argument second |
| **T5** | S5 → S6 · S6 → S7 | **Scroll — cross-dissolve** | Outgoing section: `bottom bottom → bottom top`. Incoming section: `top bottom → top top`. **They overlap for a full viewport of scroll** — a true dissolve with no pinning, no hijacking, no layout tricks beyond `position: sticky` |
| **T6** | S7 → S8 | **Scroll + time** | Fuel panel exits over the highlights band's `top 78%` entrance. Last video frame fades to ink as the first rule draws |
| **T7** | S8 → S9 → S10 → S11 | **Time** | Three `once: true` timelines at `78%`, `78%`, `72%`, then a static footer |

### The cross-dissolve in detail (T5)

```
scroll ▸───────────────────────────────────────────────────────▸

outgoing stage   ██████████████▓▓▓▓▓░░░░
                 opacity 1 ──────────▶ 0
                 trigger: bottom bottom → bottom top

incoming stage   ░░░░▓▓▓▓▓▓████████████
                 opacity 0 ──────────▶ 1
                 trigger: top bottom → top top
```

Both windows are exactly one viewport tall, so at the midpoint both stages sit
near `opacity 0.5` — the two videos are genuinely superimposed. Because neither
section is pinned, scroll position and animation progress are the same thing,
which is why the dissolve feels physical rather than scripted.

**Only one video plays during a dissolve:** `SceneMedia`'s centre-band observer
(`rootMargin: -45% 0px -45% 0px`) hands playback to whichever stage crosses the
viewport centre. The outgoing stage pauses as it leaves the band.

---

# Part D — Video asset specification

What to film, and how to encode it. Filenames are fixed by
`src/lib/config/site.ts` — **do not rename.**

## D1. Asset manifest

| Slot | File | Used by | Poster |
| --- | --- | --- | --- |
| Hero | `hero.mp4` · `hero.webm` · `hero-720.mp4` | `S0`–`S2` | `hero-poster.jpg` |
| Food | `scene-food.mp4` · `.webm` · `-720.mp4` | `S4`–`S5` | `scene-food-poster.jpg` |
| Hospitality | `scene-hospitality.mp4` · `.webm` · `-720.mp4` | `S6` | `scene-hospitality-poster.jpg` |
| Fuel | `scene-fuel.mp4` · `.webm` · `-720.mp4` | `S7` | `scene-fuel-poster.jpg` |

All under `public/media/`; provenance recorded in
`public/media/ASSET-LICENSES.md`.

## D2. Duration & looping

| Asset | Duration | Loop strategy |
| --- | --- | --- |
| Hero | **8–12 s** | Single continuous move — must loop invisibly. Cut on a slow pan, never on a hard action |
| Each scene | **10–15 s** | Loop invisibly; the dwell is `65svh` of scroll, so a short loop will be seen repeating |
| All | — | **No on-screen text, no logos, no faces recognisable as endorsers** — type is layered by the page, never burned into footage |

**Rule:** a scene video that loops visibly during the `65svh` dwell will be
noticed. Shoot long, slow, single-direction moves.

## D3. Framing & safe areas

```
┌──────────────────────────────────────────────┐
│ ▒▒▒▒▒ top scrim  h-44 (nav legibility) ▒▒▒▒▒ │
│                                              │
│                                              │
│              ← keep subject                  │
│                 out of this                  │
│                 band on                     │
│                 desktop                     │
│                                              │
│  ▓▓▓▓▓▓▓ bottom 40% — panel copy ▓▓▓▓▓▓▓▓  │
└──────────────────────────────────────────────┘
```

- **Hero:** subject in the upper-middle. The bottom 45% carries the H1, statement,
  subtitle and scroll cue — footage there must be low-detail and dark.
- **Sector stages:** the panel covers the lower portion from `S5` onward and is
  `ink-950/92` + blur, so contrast is protected — but the **first `65svh` is
  clean full-bleed**, so the composition must work with nothing over it.
- **Vignette** (`transparent 38% → rgba(0,0,0,.68)`) already darkens the
  edges; do not fight it with bright edges in the plate.

## D4. Colour grade

Per-scene tints are specified in `site.ts` — shoot plates that **need** those
tints rather than plates that fight them:

| Scene | Tint | Intent |
| --- | --- | --- |
| Food | `rgba(18, 13, 7, 0.40)` | Warm, amber, warehouse daylight |
| Hospitality | `rgba(16, 12, 7, 0.38)` | Warmest, interior tungsten |
| Fuel | `rgba(10, 11, 14, 0.42)` | Coolest, blue-black night |

All three sit under the same vignette and the same gold thread at
`var(--hero-glow-x, 18%)` — so **all three plates should carry a warm key from
the upper-left** (upper-right under RTL) to justify the gold overlay.

## D5. Encode ladder

| Variant | Spec | Selected when |
| --- | --- | --- |
| Master | 1920×1080, H.264 High, ~4–6 Mbps, yuv420p, `+faststart` | Desktop fallback |
| WebM | 1920×1080, VP9, ~3–4 Mbps | `canPlayType('video/webm; codecs="vp9"')` |
| Mobile | 1280×720, H.264, ~1.5–2.5 Mbps | `max-width: 767px` |
| Poster | JPEG, 1920×1080, ≤ 120 KB | Always — first paint, and the entire reduced-motion experience |

**Budgets:** each scene video ≤ **2.5 MB** (mobile ≤ 1.2 MB); hero ≤ 3 MB.
The architecture plan's payload budget is 1.5 MB for initial load — the hero
poster + hero video are the only media on first paint.

## D6. What must never appear in footage

| Never | Why |
| --- | --- |
| Competitor branding | Legal + brand |
| Stock people presented as Alder staff | Trust — the audit's core lesson (PRAN ships TRISCUIT placeholder copy; do not ship borrowed identity) |
| Facility exteriors you don't own | Only Alder-owned or contractually cleared plates may be captioned as Alder |
| Burnt-in text or captions | Type is layered by the page, in both locales |
| Fast cuts, whip pans, shake | Conflicts with `expo.out` and reads as noise under `scrub` |

---

# Part E — Reduced-motion static compositions

Under `prefers-reduced-motion: reduce` **no GSAP runs anywhere on this page.**
The global CSS guard in `tokens.css` also collapses every transition/animation
and disables smooth scrolling. What remains must be a designed set of frames:

| Screen | Static composition |
| --- | --- |
| **S0/S1/S2** | Hero at final position, poster (or designed fallback) behind, all type visible. Scrolling simply moves the page |
| **S3** | Full editorial spread on `paper-dim`, rule drawn, all three sector cells visible |
| **S4** | Stage at `opacity 1`, **poster still** (no video source is ever attached) |
| **S5** | Panel at full opacity over the poster |
| **S6/S7** | As S4/S5 |
| **S8/S9** | Bands fully composed, rule at full width, all items visible |
| **S10** | Gold pool + oversized type, fully composed |
| **S11** | Footer |

**QA rule:** with reduced motion enabled *and* with JavaScript disabled, the
page must be **fully readable end to end**. If any element is invisible in
either condition, the SSR contract (Principle A1.2) has been broken.

---

# Part F — Budgets & QA

## F1. Motion budgets

| Budget | Limit | Why |
| --- | --- | --- |
| Concurrent video decodes | **1** | Enforced by the centre-band observer |
| Pinned sections | **0** | No scroll hijacking anywhere |
| Scrubbed timelines on the page | **3** | Hero + 2 exit windows per scene (stage & panel) — all scoped |
| `once: true` timelines | **5** | Intro, 3 bands-variant reveals, contact |
| Animating properties | **`opacity`, `transform` only** | Never `width`, `height`, `top`, `left` |
| `will-change` | hero content, hero media only | Do not sprinkle it |
| Entrances over 1.5 s | **0** | Nothing should feel like it is loading |
| Reduced-motion GSAP instances | **0** | Not "fewer" — none |

## F2. Performance checks

| Check | Method |
| --- | --- |
| Poster paints before video | DevTools → Network, `hero-poster.jpg` in first paint; video `preload="none"` |
| Only one video decodes | DevTools → Performance, no simultaneous `VideoDecode` for two scenes |
| No video downloads on load | All three scene files absent from initial network waterfall |
| No layout shift | `CLS < 0.1` — every `<img>` and `<video>` has intrinsic dimensions |
| 60 fps during hero scrub | Performance panel, no long frames > 50 ms during `T2` |
| `svh` units | Mobile Safari: scene stages not cropped by URL bar |
| Locale switch does not leak | `/ar` after scrolling to `S6` — no English labels, no stuck tweens (the `gsap.context` revert in `useScopedGsap` is what prevents this) |

## F3. Accessibility checks

| Check | Expected |
| --- | --- |
| Skip link → `<main id="main">` | First tab stop |
| `<h1>` count per page | **1** (hero) |
| Heading order | `h1` → `h2` per section, no skips |
| Videos | `aria-hidden`, `muted`, `tabIndex={-1}`, no controls, no audio |
| Gallery controls | Labelled prev/next, `aria-live` status (`Image {current} of {total}`) |
| Focus visibility | Never removed by a motion state |
| Contrast | Gold-600 on paper = AA; body text on ink ≥ 4.5:1 |
| Reduced motion | Full readable page (Part E) |

## F4. Sign-off checklist

- [ ] Every screen readable with JS disabled
- [ ] Every screen readable with reduced motion enabled
- [ ] Every screen correct in `/ar` — RTL light pool, `origin-right` rules, Arabic leading (`rtl:leading-[1.14]` on hero)
- [ ] No demo chip, no "sample"/"illustrative" copy anywhere
- [ ] All four videos loop invisibly across the full `65svh` dwell
- [ ] ≤ 1 video decoding at any scroll position
- [ ] Locale switch mid-scroll leaves no orphaned tweens
- [ ] `npm run verify` green (currently 19/19 assertions)

---

# Part G — Build tasks

## G1. Immediate (no content dependency)

| # | Task | File |
| :---: | --- | --- |
| 1 | Confirm `heroMedia` / `sceneMedia` assets match the manifest in Part D | `src/lib/config/site.ts` |
| 2 | Verify posters are ≤ 120 KB and correctly framed | `public/media/*-poster.jpg` |
| 3 | Verify each scene loop is invisible across `65svh` of scroll | `public/media/scene-*.mp4` |
| 4 | Record encode provenance for all four assets | `public/media/ASSET-LICENSES.md` |
| 5 | Refresh stale `README.md` motion section (says `heroMedia` is `null`; it is a video) | `README.md` |

## G2. Content-dependent (blocked on intake)

| # | Task | Blocked by |
| :---: | --- | --- |
| 6 | Replace `Home.sectors.*` demo copy on `S5`/`S6`/`S7` | Intake D, E, F |
| 7 | **Delete `DemoLabel` chip from `HomeScenes.tsx`** | M7 sign-off |
| 8 | Delete `src/lib/demo/` and the `Demo` namespace | M7 sign-off |
| 9 | Replace demo galleries with rights-cleared Alder photography | Intake K |
| 10 | Replace `news` and `contact` band copy with real content | Intake B, and seed articles |

## G3. Later screens (architecture plan phases)

| Screen | Phase |
| --- | --- |
| Proof band on home (stat counters) | M4 — new `StatBand` component |
| Real news items in `S9` | M7 |
| Department-routed CTA in `S10` | M7 — replaces the "will be published" note |
| Localized 404 (motion-free) | M3 |

---

## Appendix — Screen index at a glance

| ID | Screen | Index | Surface | Trigger kind | Duration / window |
| :---: | --- | :---: | --- | :---: | --- |
| **S0** | First frame / poster | — | ink-950 | static | — |
| **S1** | Hero entrance | — | ink-950 | time | ≈ 2.4 s |
| **S2** | Hero departure | — | ink-950 | scroll | `top top → bottom top`, `scrub 0.6` |
| **S3** | Corporate introduction | `01` | **paper-dim** | time | `top 70%`, once, ≈1.9 s |
| **S4** | Food — stage dwell | `02` | ink-950 | scroll | `top bottom → top top` + `65svh` dwell |
| **S5** | Food — editorial panel | `02` | ink-950/92 | scroll | `top bottom → top 55%` |
| **S6** | Hospitality | `03` | ink-950/92 | scroll | same as S4/S5 |
| **S7** | Fuel stations | `04` | ink-950/92 | scroll | same as S4/S5 |
| **S8** | Highlights band | `05` | ink-950 | time | `top 78%`, once, ≈1.4 s |
| **S9** | News band | `06` | ink-950 | time | `top 78%`, once, ≈1.4 s |
| **S10** | Contact closing | — | ink-950 + gold pool | time | `top 72%`, once, ≈1.4 s |
| **S11** | Footer | — | ink-950 | static | — |

**Reading down the table:** one light screen (`S3`), three sticky video scenes
(`S4`–`S7`), three dark editorial beats (`S8`–`S10`), and a still ending. The
page opens in gold light, turns to paper exactly once, returns to ink, and
closes in gold light again.

---

*Companions: [`site-architecture-plan.md`](./site-architecture-plan.md) ·
[`competitor-audit-pran-foods.md`](./competitor-audit-pran-foods.md)*
