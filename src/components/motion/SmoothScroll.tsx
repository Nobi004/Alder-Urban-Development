"use client";

import type Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/motion/gsap";
import { MEDIA } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";

/** Share of the remaining distance covered per frame at 60fps. Higher is tighter. */
const LERP = 0.12;

/** Pixels. Above sub-pixel rounding, below any real scroll made by something else. */
const FOREIGN_SCROLL = 4;

/** Keys that scroll the page. Others must not interrupt a glide. */
const SCROLL_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
  " ",
  "Tab",
]);

/** Seconds of the glide to a clicked section. */
const ANCHOR_DURATION = 1.2;

/** Connects a Lenis instance to GSAP and the page. Returns the undo. */
function connect(lenis: Lenis) {
  const { body } = document;

  const raf = (time: number) => lenis.raf(time * 1000);
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);

  // While gliding, Lenis overwrites every other scroll. Give way to keys, and
  // to anything else that moved the page: anchors, find-in-page, scrollbar.
  const yieldScroll = () => {
    if (lenis.isScrolling === "smooth") lenis.reset();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (SCROLL_KEYS.has(event.key)) yieldScroll();
  };
  const onScroll = () => {
    if (Math.abs(window.scrollY - lenis.animatedScroll) > FOREIGN_SCROLL) {
      yieldScroll();
    }
  };

  // A plain mouse click on a link to a section of this page glides there.
  // `preventDefault` makes Next.js leave the click alone, so nothing else moves
  // the page. Keyboard clicks (`detail` 0) keep the native, instant jump.
  const onClick = (event: MouseEvent) => {
    if (event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link =
      event.target instanceof Element && event.target.closest<HTMLAnchorElement>("a[href]");
    if (!link || !link.hash || link.target === "_blank") return;
    const { origin, pathname, search } = window.location;
    if (link.origin !== origin || link.pathname !== pathname || link.search !== search) return;
    const section = document.getElementById(decodeURIComponent(link.hash.slice(1)));
    if (!section) return;

    // As a native jump does: the next Tab continues from the section.
    const moveFocus = () => {
      section.setAttribute("tabindex", "-1");
      section.focus({ preventScroll: true });
    };
    if (event.detail === 0) {
      requestAnimationFrame(moveFocus);
      return;
    }

    event.preventDefault();
    if (link.hash !== window.location.hash) {
      window.history.pushState(null, "", link.hash);
    }
    // Next frame: the mobile menu has closed by then and released the scroll.
    requestAnimationFrame(() => {
      const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
      const top = section.getBoundingClientRect().top + window.scrollY - (padding || 0);
      lenis.scrollTo(top, { duration: ANCHOR_DURATION, force: true });
      moveFocus();
    });
  };
  window.addEventListener("click", onClick, true);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("scroll", onScroll);

  // The mobile menu locks the body, which Lenis's own `autoToggle` (it only
  // watches <html>) does not see.
  const syncLock = () => {
    if (body.style.overflow === "hidden") lenis.stop();
    else lenis.start();
  };
  const lockObserver = new MutationObserver(syncLock);
  lockObserver.observe(body, { attributeFilter: ["style"] });
  syncLock();

  return () => {
    lockObserver.disconnect();
    window.removeEventListener("click", onClick, true);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("scroll", onScroll);
    gsap.ticker.remove(raf);
    gsap.ticker.lagSmoothing(500, 33); // GSAP's defaults; there is no getter.
    lenis.destroy();
  };
}

/**
 * Smooth wheel scrolling on desktop. Everything else keeps native scroll, and
 * tokens.css turns CSS smooth scrolling off for the same screens.
 *
 * Lenis's `anchors` option stays off: Next.js handles the same click, so the
 * page would move twice. `onClick` above does it instead.
 */
export function SmoothScroll() {
  useScopedGsap(() => {
    gsap.matchMedia().add(MEDIA.desktop, () => {
      let cancelled = false;
      let disconnect: (() => void) | undefined;

      // Imported here so phones never download it.
      void import("lenis").then(({ default: Lenis }) => {
        if (cancelled) return;
        disconnect = connect(
          new Lenis({
            lerp: LERP,
            // Lets the open menu scroll while the page is stopped.
            allowNestedScroll: true,
            // <html> has a fixed height, so Lenis's resize observer would miss
            // page growth (pins, late images). This measures live instead.
            naiveDimensions: true,
          }),
        );
      });

      return () => {
        cancelled = true;
        disconnect?.();
      };
    });
  });

  return null;
}
