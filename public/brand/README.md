# `public/brand/`

Reserved for the authoritative Alder Urban Development brand assets.

Nothing here yet on purpose: the brief states the existing logo and brand
colours are authoritative and must not be replaced or imitated.

## Expected contents

| File | Consumed by |
| --- | --- |
| `logo.svg` (or `.png`) — full lockup, light + dark variants | `src/components/ui/LogoMark.tsx` |
| `favicon.ico` / `icon.svg` | `src/app/favicon.ico` (move here when supplied) |

## When the assets arrive

1. Drop the files into this folder.
2. Replace the markup in **`src/components/ui/LogoMark.tsx`** — it is the only
   place that renders the mark.
3. Swap the provisional values in **`src/styles/tokens.css`** for the official
   brand colours and typefaces.

No other file hardcodes brand values, so nothing else needs to change.
