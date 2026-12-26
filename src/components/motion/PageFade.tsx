"use client";

import { useLayoutEffect, ViewTransition } from "react";

/** Transition type set on the language links. Also used in motion.css. */
export const LOCALE_SWITCH = "locale-switch";

/**
 * Cross-fades the page when the language changes. Render once, in the root
 * layout. The timing is in motion.css.
 *
 * Each language has its own copy of the layout. React sees this marker leave
 * with one and arrive with the other under the same name, and runs a view
 * transition. It starts once the new page is ready, so nothing freezes while
 * loading. Browsers without view transitions just navigate.
 */
export function PageFade() {
  // React leaves the page itself out of a view transition unless <html> has an
  // inline name. "root" is the browser's own default, so nothing else changes.
  // A layout effect, because React checks right after those have run.
  useLayoutEffect(() => {
    document.documentElement.style.viewTransitionName = "root";
  }, []);

  return (
    <ViewTransition
      name="page-fade"
      default="none"
      share={{ [LOCALE_SWITCH]: "auto", default: "none" }}
    >
      <span hidden />
    </ViewTransition>
  );
}
