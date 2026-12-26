# Animation plan

**Status:** approved by the owner on 2026-12-25, including two pinned sections on
desktop. WebGL is decided after wave 3.

| Part | State |
| --- | --- |
| Wave 0: preparation | Done, except P1 (nothing is committed) |
| Wave 1: building blocks | Done, some of them inside the first section that uses them |
| Wave 2: sections | Done. The owner approved the hero style on 2026-12-25. |
| Wave 3: site-wide details | Done |
| Wave 5: 3D film | Done, then replaced by a film of real footage on 2026-12-26 |
| Wave 4: WebGL and other options | **Waiting for the owner.** Recommended: wait. |
| Final wave | Z2 and Z3 done. Z1 needs the owner's phones. |

Changes made while building: the hero entrance (H1, H2) is CSS in
`src/styles/motion.css`, not GSAP hooks, so it starts before JavaScript. Phones
get the letter-by-letter headline too, because in CSS it costs nothing. The food
route and fuel road (D1 and the fuel drive) were built, then replaced by the 3D film. Effects are
components (for example `RoomStack.tsx`), not the hook files named below. The
highlight panels animate `flex-grow` on hover, the one exception to "never size".

**Goal:** turn the public site into a motion-led portfolio at the level of
award-winning studio sites, clearly ahead of PRAN's, in English and Arabic,
without making it slow or hard to use.

**How:** many small sub-agents. Each one builds one effect in one file. Different
agents check the result.

## 1. What the research showed

### PRAN

From the live homepage on 2026-12-25 and the earlier
[audit](competitor-audit-pran-foods.md):

| PRAN | What Alder does instead |
| --- | --- |
| A banner slider with text over product photos | One film-like story that moves with the scroll |
| A Bootstrap page of separate blocks | One continuous gold line that connects every section |
| 14.8 MB of page files, uncompressed (audit) | Strict speed limits, checked after every wave |
| No Arabic site (audit) | Arabic animation designed on its own, not mirrored |

PRAN is far ahead on proof: years, countries, products. Animation cannot replace
that. Real company facts are still needed before launch.

### What award-level sites do now

| Pattern | Where it is seen | Use here |
| --- | --- | --- |
| Large type that moves | Mat Voyce, MONOLOG, Longbow | Hero, section titles, closing |
| Weighted smooth scroll | By-Kin | Whole site, desktop only |
| Scroll-told story sections | Floema, Vectr | Food, hospitality, fuel |
| Cards that stack while scrolling | MindMarket | Hospitality rooms |
| Animated full-screen menu | Floema | Mobile menu |
| Small hover reactions | House of Honey | Links, cards, news |
| Cursor-reactive light or particles | Oryzo AI | Hero and closing light |
| WebGL image effects | Julien Calot, Indigo Laboratory | Optional last wave |

The same sources stress that motion must have a purpose, hold up on a mid-range
phone, and have a reduced-motion version.

Sources: [juror's review of 2026 winners](https://www.hontran.dev/blog/best-award-winning-websites-2026)
(the author built several of the sites listed),
[mechanics of 2026 winners](https://github.com/coroboros/research/blob/main/articles/award-winning-websites-2025-2030/winners/awwwards-2026-winners.md)
(independent notes, not published by Awwwards).

### Where our site is today

- Good base: licensed video, GSAP 3.15.1, clean reduced-motion handling, Arabic
  layout.
- Most sections use the same effect: fade up plus a masked headline.
- **Layout bug:** in `HomeScenes.tsx` the food gallery and the hospitality rooms
  are nested inside the left column, so the right half is empty on desktop.
- `framer-motion` is loaded only for the mobile menu.
- `scroll-behavior: smooth` in `tokens.css` will fight a smooth-scroll library.

## 2. Creative direction: the gold thread

One idea ties the page together. A thin gold line starts in the hero and draws
itself down the page as the visitor scrolls. It changes meaning in each section:

| Section | The line becomes |
| --- | --- |
| Hero | A horizon of light |
| Introduction | The rule under the statement |
| Food | A delivery route, from source to table |
| Hospitality | The outline of a doorway that opens |
| Fuel | The centre line of a road at night |
| Closing | The line draws a frame around the last headline |

It uses the existing gold and black, so it needs no new brand decisions.

## 3. Homepage, scene by scene

Times are in seconds. "Scrubbed" means tied to scroll and reversible.

| # | Scene | Animation | Phone version | Reduced motion |
| --- | --- | --- | --- | --- |
| 1 | **Hero entrance** | Video opens from a thin horizontal slit to full screen (1.2). Headline rises letter by letter in English, word by word in Arabic (0.9, stagger 0.03). Never hides the page behind a loader. | Lines instead of letters | Finished frame |
| 2 | **Hero light** | A soft gold light follows the cursor | None | None |
| 3 | **Hero exit** | Scrubbed: the full-screen video shrinks into a rounded frame while the three headline words drift apart | Smaller movement | Plain scroll |
| 4 | **Sector ribbon** | "Food · Hospitality · Fuel" runs sideways. Speed and direction follow the scroll. Has a pause button. | Same, slower | Static line |
| 5 | **Introduction** | Scrubbed: the statement lights up word by word, from grey to black | Same | Full-colour text |
| 6 | **Sector index** | Hovering or focusing a sector shows its image in a frame that follows the cursor | Image shown in the card | Image fades in |
| 7 | **Food** | Pinned: four categories slide sideways along the gold route. Each stop lights up on arrival. Arabic travels the other way. | Normal vertical list, line on the side | Vertical list |
| 8 | **Food gallery** | Drag with inertia. Images wipe open. Existing buttons and arrow keys keep working. | Swipe | Buttons, no movement |
| 9 | **Hospitality entrance** | Scrubbed: the doorway outline opens and the video is revealed through it | Simple wipe | Video still |
| 10 | **Hospitality rooms** | Room cards stack on top of each other; the card behind shrinks and dims | Same, no shrink | Normal list |
| 11 | **Fuel** | Pinned: the road line runs toward the viewer, a headlight sweep reveals each service in turn | Sweep only, not pinned | Normal list |
| 12 | **Highlights** | Three panels open like shutters, one per sector | Stagger only | Static |
| 13 | **News** | Rows slide in; hovering underlines the title and moves the arrow | Slide only | Static |
| 14 | **Closing** | Very large headline fills with gold as it enters. Light follows the cursor. | Fill only | Gold headline |
| 15 | **Footer** | Revealed from under the closing section, with a large wordmark rising | Rise only | Static |

**Across the site**

| # | Element | Animation |
| --- | --- | --- |
| 16 | Header | Hides on scroll down, returns on scroll up or keyboard focus |
| 17 | Menu | Opens as a gold-edged curtain; links rise one by one |
| 18 | Links and buttons | Text rolls on hover; icon buttons lean slightly toward the cursor |
| 19 | Cursor label | A small label such as "Drag" follows the normal cursor. The normal cursor is never hidden. |
| 20 | Progress | A thin gold line shows how far down the page you are |
| 21 | Language switch | Soft cross-fade between English and Arabic |

## 4. Technical choices

| Topic | Choice | Why |
| --- | --- | --- |
| Engine | GSAP with ScrollTrigger, SplitText, DrawSVG, Draggable and Inertia | Already installed, and all plugins are free |
| Smooth scroll | **Lenis** (new, small dependency) | GSAP's ScrollSmoother moves the page with transforms, which breaks the `position: sticky` our scenes use |
| Menu | Rebuild in GSAP, then remove `framer-motion` | One animation engine, less JavaScript |
| Page changes | React `<ViewTransition>` | Supported by the installed Next.js 16.5 and React 19.3 |
| WebGL | Optional, last, and only if the speed limits still pass | Highest cost and risk |
| Tests | Playwright (new, development only) | There are no browser tests today |

**Change to an existing rule.** [video-motion-plan.md](video-motion-plan.md) says
"no pinning" and allows no pinned sections. This plan allows **two**: food and
fuel, on desktop only. If approved, record it in [decisions.md](decisions.md).
The other rules stay: the page is complete without JavaScript, and nothing
animates under reduced motion.

### Limits every wave must meet

| Limit | Value |
| --- | --- |
| Largest Contentful Paint | 2.5 s or less on a simulated mid-range phone |
| Layout shift (CLS) | 0.1 or less |
| Interaction delay (INP) | 200 ms or less |
| Added JavaScript on the homepage | 60 KB or less, compressed, before WebGL |
| Pinned sections | 2 or fewer, each no longer than 2.5 screens of scroll |
| Videos playing at once | 1 |
| Animated properties | `transform`, `opacity`, `clip-path`; SVG line drawing. Never size or position. |
| Entrance length | 1.5 s or less |
| Anything that moves by itself for over 5 s | Must have a pause control |

If the site already misses a limit before we start, that number becomes the
baseline: no wave may make it worse, and the final wave must fix it.

### Measured on the homepage

Median of 3 runs with `npm run measure`: a local production build with no
backend. The phone is simulated, not a real one.

| | Content shown (LCP) before | After | Layout shift | JavaScript before | After |
| --- | --- | --- | --- | --- | --- |
| Phone, English | 1.0 s | 2.1 s | 0 | 271 KB | 239 KB |
| Phone, Arabic | 1.1 s | 2.1 s | 0 | 271 KB | 239 KB |
| Desktop, English | 0.1 s | 1.1 s | 0 | 271 KB | 246 KB |
| Desktop, Arabic | 0.1 s | 1.2 s | 0 | 271 KB | 246 KB |

The later time is the entrance itself: the text the browser measures now fades in.

- Taps on the simulated phone (menu, gallery, pause) answered in 40 to 128 ms, one
  run each. This is a sample, not a full INP measurement.
- The longest freeze while loading on the simulated phone is about 0.3 s. After
  the hero alone it was 0.15 s. It comes from setting up all scroll effects at once.

### Review

Checkers tested the hero, then the whole page: behaviour, Arabic, accessibility,
and screen sizes. Problems they confirmed were fixed, most with a test in
`tests/motion/`. Known limits:

- Real phones, Safari, Firefox and a real screen reader were not tested.
- News was only seen in its empty state, because no article is published.
- On screens over 1920 px the content stays in a 1280 px column.
- At 320 px with text also doubled, the page is 12 px too wide.
- Without JavaScript the menu and gallery buttons do nothing. All content shows.
- The gold light trails the cursor slightly while the page scrolls.

## 5. How the sub-agents work

**One effect, one file, one agent.** Effects are hooks, for example
`useHeroEntrance.ts`. A separate wiring agent connects the hooks to the section.
Two agents never edit the same file.

| Role | Does | Must not |
| --- | --- | --- |
| **Lead** (main session) | Sends tasks, runs `npm run check`, updates docs | Skip a failed check |
| **Builder** | Writes one effect in its own file | Edit any other file |
| **Wirer** | Connects finished effects in one section | Change an effect's design |
| **Checker** | Tests in a browser and reports problems | Edit code, or check work it wrote |
| **Fixer** | Fixes one reported problem | Add anything else |

**Rules**

1. At most **4 builders at a time**, so the computer stays usable.
2. Only the lead changes shared files: `tokens.css`, `messages/*.json`,
   `package.json`, `page.tsx`, `layout.tsx`. Builders ask for what they need in
   their report.
3. Builders run lint on their own file. Only the lead runs the type check, build
   and full gate, one at a time.
4. A problem gets 3 fix attempts, then it stops and is reported to the owner.
5. Each wave ends with the full gate, the checkers, and the owner looking at it.
6. No commits or pushes unless the owner asks.

**Brief given to every builder**

```text
Task:        <ID and name>
Read first:  AGENTS.md, docs/animation-plan.md sections 3 and 4,
             <the section's current file>, the matching GSAP skill
Build:       <one effect, with its exact behaviour from section 3>
Your file:   <path>. Do not edit anything else.
Must have:   import GSAP only from @/lib/motion/*; use useScopedGsap;
             run only under prefers-reduced-motion: no-preference;
             phone version; correct in Arabic; full cleanup on unmount
Do not:      invent copy or facts, add packages, hide content with CSS
Report:      what you built, how you tested it, shared changes you need,
             anything not done
```

## 6. Tasks

### Wave 0: Prepare (lead only, in order)

| ID | Task | Done when |
| --- | --- | --- |
| P1 | Commit the finished bug fixes, if the owner agrees, and start a new branch | Clean starting point |
| P2 | Install the official skills: `greensock/gsap-skills` and `vercel-react-view-transitions`. Read them before use. | Skills listed |
| P3 | Add Lenis and Playwright with fixed versions | Full gate passes |
| P4 | Measure today's speed on phone and desktop, `/en` and `/ar` | Numbers written in this file |
| P5 | Split `HomeScenes.tsx` and `HomeBands.tsx` into one file per section. No visual change. | Before and after screenshots match |
| P6 | Fix the empty right column | Gallery and rooms sit on the right on desktop |

### Wave 1: Building blocks

Batch 1 runs first. Batches 2 and 3 depend on it.

| ID | Batch | One job | File | Done when |
| --- | --- | --- | --- | --- |
| F1 | 1 | Shared durations, easings, breakpoints | `src/lib/motion/tokens.ts` | Values match `tokens.css` |
| F2 | 1 | Register the extra GSAP plugins | `src/lib/motion/gsap.ts` | Admin pages do not load them |
| F3 | 1 | Browser test setup: screenshots, console errors, reduced motion | `tests/motion/` | Passes on today's site |
| F4 | 2 | Smooth scroll: desktop only, anchor links, pauses when the menu is open | `src/components/motion/SmoothScroll.tsx` | Keyboard, search and `#links` still work |
| F5 | 2 | Text reveal: letters in English, words in Arabic | `src/components/motion/SplitReveal.tsx` | Arabic letters stay joined; screen readers read whole words |
| F6 | 2 | Image wipe reveal | `src/components/motion/ImageReveal.tsx` | No layout shift |
| F7 | 2 | Drawn gold line | `src/components/motion/GoldThread.tsx` | Draws and reverses with scroll |
| F8 | 3 | Moving ribbon with pause button | `src/components/motion/Marquee.tsx` | Loops with no jump, both directions |
| F9 | 3 | Magnetic hover for buttons | `src/components/motion/Magnetic.tsx` | Mouse only; click area does not move away |
| F10 | 3 | Cursor label | `src/components/motion/CursorLabel.tsx` | Hidden on touch; ignored by screen readers |
| F11 | 3 | Cursor light | `src/components/motion/PointerGlow.tsx` | Moves by transform only |

### Wave 2: Sections

New files go in `src/components/sections/<section>/`. Each row is one agent. The
wirer runs after its section's builders finish.

| ID | Section | One job | File |
| --- | --- | --- | --- |
| H1 | Hero | Video slit opening | `useHeroOpening.ts` |
| H2 | Hero | Headline entrance | `useHeroHeadline.ts` |
| H3 | Hero | Shrink to frame on exit | `useHeroExit.ts` |
| H4 | Hero | **Wire** H1 to H3 and the cursor light | `HeroScene.tsx` |
| R1 | Ribbon | Sector ribbon using F8 | `SectorRibbon.tsx` |
| I1 | Introduction | Word-by-word light-up | `useStatementFill.ts` |
| I2 | Introduction | Image that follows the cursor | `SectorPreview.tsx` |
| I3 | Introduction | **Wire** I1 and I2 | `IntroScene.tsx` |
| D1 | Food | Pinned sideways journey | `useFoodJourney.ts` |
| D2 | Food | Route drawing and stop markers | `FoodRoute.tsx` |
| D3 | Food | Drag gallery | `src/components/ui/Gallery.tsx` |
| D4 | Food | **Wire** D1 to D3 | `FoodScene.tsx` |
| T1 | Hospitality | Doorway opening | `useDoorwayReveal.ts` |
| T2 | Hospitality | Stacking room cards | `RoomStack.tsx` |
| T3 | Hospitality | **Wire** T1 and T2 | `HospitalityScene.tsx` |
| U1 | Fuel | Road line drawing | `RoadLine.tsx` |
| U2 | Fuel | Pinned headlight sweep and services | `useHeadlightSweep.ts` |
| U3 | Fuel | **Wire** U1 and U2 | `FuelScene.tsx` |
| B1 | Highlights | Shutter panels | `HighlightsBand.tsx` |
| B2 | News | Row reveal and hover; also the empty state | `NewsBand.tsx` |
| B3 | Closing | Gold headline fill and light | `ContactClosing.tsx` |

Order: hero and ribbon first, then **stop and show the owner**. The style is
agreed on the hero before the rest is built. Then introduction and food, then
hospitality and fuel, then the bands.

### Wave 3: Site-wide details

| ID | One job | File |
| --- | --- | --- |
| C1 | Header hide and show | `SiteHeader.tsx` |
| C2 | Menu curtain in GSAP; keep focus trap, Escape and scroll lock | `MobileNav.tsx` |
| C3 | Rolling link text | `DesktopNav.tsx` |
| C4 | Footer reveal and wordmark | `SiteFooter.tsx` |
| C5 | Page progress line | `src/components/motion/ScrollProgress.tsx` |
| C6 | Language cross-fade | `LocaleSwitcher.tsx` |
| C7 | Join the gold thread between sections (lead) | `page.tsx` |
| C8 | Remove `framer-motion` after C2 (lead) | `package.json` |

### Checks after every wave

Seven checkers, each with one question. They only report.

| ID | Question |
| --- | --- |
| Q1 | **Accuracy:** does each effect match section 3 exactly? |
| Q2 | **Arabic:** are direction, letter joining and line order right in `/ar`? |
| Q3 | **Accessibility:** do keyboard, screen reader text, focus, contrast and pause controls work? |
| Q4 | **Reduced motion and no JavaScript:** is everything visible and still? |
| Q5 | **Speed:** are all limits in section 4 met? |
| Q6 | **Screens:** is it right at 375, 768, 1280 and 1920 px wide, and after resizing? |
| Q7 | **Cleanup:** fast scrolling, back button and language switch leave no stuck animation or console error? |

Each confirmed problem goes to one fixer, then the checker who found it tests
again.

### Wave 4: Optional, decide after wave 3

| ID | Task | Condition |
| --- | --- | --- |
| W1 | WebGL ripple between sector images, desktop only, loaded late | Speed limits still have room |
| W2 | Page transitions for news, careers and sector pages | Those pages exist |
| W3 | Animated number counters | Real, sourced figures from the company |

### Wave 5: 3D supply chain film

Added on 2026-12-25 at the owner's request: more cinematic, and about the products
and the supply chain. One unbroken camera move follows a crate, driven by scroll.

| ID | Shot | Status |
| --- | --- | --- |
| F1 | Harvest | Done |
| F2 | Cold store | Done |
| F3 | Loading | Done. The owner approved the style on 2026-12-25. |
| F4 | Night road | Done |
| F5 | Fuel station | Done |
| F6 | Hotel | Done |
| F7 | Move the film to the homepage in place of the food route and fuel road, and measure speed again | Done |

### Final wave

| ID | Task |
| --- | --- |
| Z1 | Full test on a real Android phone, an iPhone and Safari (needs the owner's devices) |
| Z2 | Update `architecture.md`, `decisions.md`, `progress.md` and `video-motion-plan.md` |
| Z3 | Final full gate and before/after speed table |

**Total:** 6 preparation, 11 building-block, 21 section, 8 site-wide and 3 final
tasks, plus 7 checks after each wave and 3 optional tasks.

## 7. Risks

| Risk | Answer |
| --- | --- |
| Too much motion hides the message | One main effect per section. Q1 rejects extras. |
| Slow on phones | No pinning, letter splitting or cursor effects there |
| Smooth scroll annoys some people | Desktop only, light, off under reduced motion |
| Effects from many agents feel mismatched | Shared timings (F1), one creative idea, one lead, hero approved first |
| Demo text looks finished once animated | Keep the "Concept preview" labels until real content arrives |
| Stock footage looks generic | Real Alder photos and video would improve the site more than any effect |

## 8. Decisions needed from the owner

1. **Approve the gold-thread idea** and the scene list.
2. **Allow two pinned sections** (food and fuel, desktop only). Recommended: yes.
3. **WebGL:** decide after wave 3. Recommended: wait.
4. **Real content:** are Alder photos, video or figures available? Not needed to
   start.
