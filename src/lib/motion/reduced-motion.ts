"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onStoreChange: () => void): () => void {
  const mediaQuery = window.matchMedia(QUERY);
  mediaQuery.addEventListener("change", onStoreChange);
  return () => mediaQuery.removeEventListener("change", onStoreChange);
}

function getSnapshot(): boolean {
  return window.matchMedia(QUERY).matches;
}

/** Server snapshot — no motion is assumed before hydration. */
function getServerSnapshot(): boolean {
  return false;
}

/** Non-React check for places where a hook cannot be used. */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) {
    return false;
  }
  return window.matchMedia(QUERY).matches;
}

/**
 * Reactive `prefers-reduced-motion` flag.
 *
 * Backed by `useSyncExternalStore`, so it subscribes to the media query
 * instead of syncing state inside an effect, and returns `false` during SSR
 * so the server and the first client render agree.
 */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
