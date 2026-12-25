"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { gsap } from "@/lib/motion/gsap";
import { usePrefersReducedMotion } from "@/lib/motion/reduced-motion";
import { DURATION, EASE } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";
import { cn } from "@/lib/utils/cn";
import { DesktopNav } from "./DesktopNav";
import { LocaleSwitcher } from "./LocaleSwitcher";

interface MobileNavProps {
  open: boolean;
  onClose: () => void;
}

interface MenuPanelProps extends MobileNavProps {
  reducedMotion: boolean;
  /** The closing animation has ended; the panel can leave the DOM. */
  onClosed: () => void;
}

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** GSAP's name for the `--ease-in-out-quint` token. */
const CURTAIN_EASE = "power4.inOut";

/** Seconds. The whole opening ends by 0.9, the whole closing by 0.45. */
const OPEN = { curtain: 0.55, linksAt: 0.32, link: 0.38, linkSpread: 0.18, footerAt: 0.58 };
const CLOSE = { curtainAt: 0.05, curtain: 0.4 };

/**
 * Full-screen navigation overlay for small viewports: a curtain with a gold
 * lower edge falls, then the links rise out of masks.
 *
 * Accessibility contract:
 *  - focus moves into the panel on open and is restored on close,
 *  - Tab cycles inside the panel (focus trap),
 *  - Escape closes it,
 *  - background scrolling is locked while open, and released as soon as
 *    closing starts: a link click scrolls the page on the next frame,
 *  - while the closing animation plays it is `inert`, and once closed it is
 *    removed from the DOM, so no hidden focusable elements are left behind.
 *
 * With reduced motion it opens and closes instantly.
 */
export function MobileNav({ open, onClose }: MobileNavProps) {
  const reducedMotion = usePrefersReducedMotion();
  // Outlives `open` by the length of the closing animation.
  const [mounted, setMounted] = useState(open);

  if (open && !mounted) setMounted(true);
  if (!open && mounted && reducedMotion) setMounted(false);

  if (!mounted) return null;
  return (
    <MenuPanel
      open={open}
      onClose={onClose}
      reducedMotion={reducedMotion}
      onClosed={() => setMounted(false)}
    />
  );
}

/** Separate component, so its GSAP context is dropped each time the menu closes. */
function MenuPanel({ open, onClose, reducedMotion, onClosed }: MenuPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  /** Id of the section whose link closed the menu. */
  const destinationRef = useRef("");
  const t = useTranslations("A11y");

  useScopedGsap(
    () => {
      const panel = panelRef.current;
      const footer = footerRef.current;
      if (!panel || !footer) return;
      const items = gsap.utils.toArray<HTMLElement>("nav li", panel);
      const links = gsap.utils.toArray<HTMLElement>("nav li > a", panel);

      const interrupted = timelineRef.current !== null;
      timelineRef.current?.kill();

      if (reducedMotion) {
        // The markup alone is the open menu.
        gsap.set([panel, footer, ...items, ...links], { clearProps: "all" });
        return;
      }

      // Every tween is a `to`, so an interrupted menu continues from where it is.
      const timeline = gsap.timeline();
      timelineRef.current = timeline;

      if (open) {
        if (!interrupted) {
          gsap.set(panel, { yPercent: -100 });
          gsap.set(links, { yPercent: 110 });
          gsap.set(footer, { opacity: 0 });
        }
        // The masks. Not `overflow: hidden`: focusing a link that is still
        // below its mask would scroll it. Room at the sides for wide glyphs.
        gsap.set(items, { clipPath: "inset(0px -16px)" });
        timeline
          .to(
            panel,
            { yPercent: 0, duration: OPEN.curtain, ease: interrupted ? EASE.out : CURTAIN_EASE },
            0,
          )
          // On the <li>: the links themselves are moved by the opening.
          .to(items, { opacity: 1, duration: DURATION.fast, ease: "none" }, 0)
          .to(
            links,
            {
              yPercent: 0,
              duration: OPEN.link,
              ease: EASE.out,
              stagger: { amount: OPEN.linkSpread },
            },
            OPEN.linksAt,
          )
          .to(footer, { opacity: 1, duration: DURATION.base, ease: "none" }, OPEN.footerAt)
          // Masks off, or they would cut the focus outline.
          .set(items, { clearProps: "clipPath" });
      } else {
        timeline
          .to([...items, footer], { opacity: 0, duration: DURATION.fast, ease: "none" }, 0)
          .to(
            panel,
            { yPercent: -100, duration: CLOSE.curtain, ease: CURTAIN_EASE },
            CLOSE.curtainAt,
          )
          .eventCallback("onComplete", onClosed);
      }

      // Runs on unmount only (and React's development double run, which must
      // then start from the beginning again).
      return () => {
        timeline.kill();
        timelineRef.current = null;
      };
    },
    { dependencies: [open, reducedMotion], scope: panelRef },
  );

  // Apart from the key handling below, whose `onClose` can change between
  // renders: that must not move focus or touch the scroll lock.
  useEffect(() => {
    if (!open) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    // The button is still above the screen; the browser must not scroll to it.
    closeButtonRef.current?.focus({ preventScroll: true });
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = "";
      // After a section link the next Tab continues from that section, as with a
      // normal page link. Otherwise focus returns to the menu button.
      const section = document.getElementById(destinationRef.current);
      section?.setAttribute("tabindex", "-1");
      (section ?? previouslyFocused)?.focus({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;

      const items = Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [],
      );
      if (items.length === 0) return;

      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const inside = panelRef.current?.contains(active) ?? false;

      if (event.shiftKey && (!inside || active === first)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !inside)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-label={t("mainNavigation")}
      inert={!open}
      className={cn(
        // Above the header (z-50), whose menu button would cover the close button.
        "fixed inset-0 z-[60] flex flex-col bg-ink-950 text-paper xl:hidden [&_:focus-visible]:outline-gold-400",
        !open && "pointer-events-none",
      )}
    >
      <div className="flex shrink-0 items-center justify-between px-6 py-5">
        <span className="text-[0.7rem] tracking-label opacity-60">{t("mainNavigation")}</span>
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label={t("closeMenu")}
          className="rounded-full border border-paper/25 p-2 transition-colors duration-fast hover:bg-paper/10"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>

      <nav
        aria-label={t("mainNavigation")}
        onClickCapture={(event) => {
          const link = (event.target as Element).closest<HTMLAnchorElement>("a[href]");
          destinationRef.current = link?.hash.slice(1) ?? "";
        }}
        className="flex min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-4"
      >
        {/* `my-auto`, not `items-center`: centring would cut off the first
            links when the list is taller than a short landscape screen. */}
        <DesktopNav
          className="my-auto w-full flex-col items-start gap-1"
          itemClassName="font-display text-[length:clamp(2.2rem,9vw,4rem)] leading-[1.15] font-light tracking-[var(--tracking-display)] whitespace-normal normal-case after:bottom-0 rtl:leading-[1.4]"
          onNavigate={onClose}
        />
      </nav>

      <div ref={footerRef} className="shrink-0 border-t border-paper/15 px-6 py-5">
        <LocaleSwitcher label={t("localeSwitcherLabel")} />
      </div>

      {/* The curtain's lower edge. Part of the panel, so it travels with it. */}
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px bg-gold-400" />
    </div>
  );
}
