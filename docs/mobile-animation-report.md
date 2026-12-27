# Why the animations fail on phones

Checked 2026-12-27 on the live site (`alder-urban-development.vercel.app`, `/en` homepage)
and on the local dev server. No real phone was used.

**Fixed the same day:** steps 1 to 3 of the suggested fix are done and tested in Chrome with the
iPhone rules imitated. Steps 4 and 5 are open. The findings below describe the code
before the fix (`13c71fd`).

## Answer

On an iPhone, the most likely cause is a deadlock in `src/lib/motion/clip.ts`: the page waits
for a clip's first picture before it presses play, and iPhone Safari does not load
that picture until play is pressed. Every clip except the hero then stays a still.

## Causes

### 1. Clips never start on iPhone (most likely)

- `loadClip` sets `preload = "auto"` and waits for `loadeddata` (`clip.ts:39-43`).
  `play()` runs only after that (`clip.ts:76`, `JourneyFilm.tsx:260`).
- iPhone Safari is reported to treat `preload="auto"` as "metadata only"
  ([WebKit bug 197608](https://bugs.webkit.org/show_bug.cgi?id=197608), open when read;
  its latest comments are from 2023).
- The hero works because `HeroVideo.tsx` calls `play()` straight away.
- The code dates from `712c1cb` (2026-12-26 00:53, the homepage redesign). The last commit,
  `13c71fd`, kept it.

| Test on the live homepage, phone-size Chrome | Clips that played |
| --- | --- |
| Normal | Hero and 15 others. The last two food strip clips had not had time. |
| With the iPhone rule imitated | Hero only |
| With "reduce motion" on | None |

The second row shows what the rule does to this code. It does not prove that a
given iPhone applies the rule.

### 2. The phone's own settings

- **Reduce Motion (iPhone) or Remove animations (Android)** switches off every
  animation and clip. This is by design: all of them require `prefers-reduced-motion: no-preference`.
- **iPhone Low Power Mode:** WebKit's code has a rule that refuses video without a tap.
  The site ignores the refusal and does not try again on a tap, so the
  hero would stay still too. Not tested.

### 3. Opening the dev server from a phone

`next.config.ts` allows only `localhost` and `127.0.0.1`. Opened through the computer's
network address, the page never became interactive: Next.js blocked `/_next/hmr`, React did
not start, and the hero had no video. Through `localhost` it worked. This affects
only `npm run dev`, not the live site.

### 4. Effects left out on phones on purpose

| Effect | Runs from |
| --- | --- |
| Sector cards dealt from a stack (phones get a simple rise) | 768 px |
| Pictures drifting in their frames, room picture zoom, room cards shrinking | 768 px |
| Smooth scroll, cursor light, cursor label, magnetic buttons | 1024 px with a mouse |

The hero's closing effect runs at 40% strength on phones.

## Ruled out

- Old version or missing files: `main` contains the last commit, and the seven media files
  checked load from the live site at full size.
- Video format: the phone clips are H.264, yuv420p, with the index at the front.
- Scroll animations: in phone-size Chrome, touch scrolling worked, no checked headline, card or
  step was left unfinished, nothing overflowed sideways and there were no errors.

## Also seen

In the film on a 390 px screen, "Skip the film" and the pause button touch the last line
of the "Hotel" caption.

## Suggested fix

1. In `clip.ts`, call `play()` as soon as the source is set for a clip that should be playing, and
   show it on `playing`. Do not make preloading wait for `loadeddata`. Apply the same to `JourneyFilm`.
2. If the browser refuses, try again on the visitor's first tap.
3. Add a browser test that imitates the iPhone rule.
4. Add the computer's network address to `allowedDevOrigins` if phones should open the dev server.
5. Confirm on a real iPhone, with Low Power Mode off and then on.

## Not checked

A real iPhone or Android phone, Safari, Firefox, the Arabic page and the inner pages.
The sector pages use the same clip code, so cause 1 should apply there too.
