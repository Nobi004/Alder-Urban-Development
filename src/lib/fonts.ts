import { Cormorant_Garamond, IBM_Plex_Sans_Arabic, Manrope } from "next/font/google";

/*
 * Provisional type pairing — see `src/styles/tokens.css`.
 *   Latin display : Cormorant Garamond (editorial serif)
 *   Latin text    : Manrope (neutral grotesque)
 *   Arabic        : IBM Plex Sans Arabic, swapped in for *both* roles under
 *                   `[dir="rtl"]` so Arabic never falls back to a Latin face.
 * Shared by both root layouts (public site and /admin) so the staff panel
 * wears the same typography as the brand. Replace these three definitions
 * when the brand typography is supplied.
 */
export const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

export const cormorant = Cormorant_Garamond({
  weight: ["300", "400"],
  subsets: ["latin"],
  variable: "--font-cormorant",
  display: "swap",
});

export const arabicPlex = IBM_Plex_Sans_Arabic({
  weight: ["300", "400", "500", "600"],
  subsets: ["arabic", "latin"],
  variable: "--font-arabic-plex",
  display: "swap",
  // Both languages share one layout, so preloading would send these eight files
  // to English visitors too. The browser fetches the ones a page uses.
  preload: false,
});

/** Class string for `<html>` — attaches all three CSS variables. */
export const fontVariables = `${manrope.variable} ${cormorant.variable} ${arabicPlex.variable}`;
