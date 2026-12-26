"use client";

import { useEffect, useState } from "react";
import { Menu } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { MobileNav } from "@/components/navigation/MobileNav";
import { DesktopNav } from "@/components/navigation/DesktopNav";
import { primaryNav } from "@/lib/config/site";
import { LocaleSwitcher } from "@/components/navigation/LocaleSwitcher";
import { LogoMark } from "@/components/ui/LogoMark";
import { Container } from "@/components/layout/Container";
import { ScrollProgress } from "@/components/motion/ScrollProgress";
import { cn } from "@/lib/utils/cn";

interface SiteHeaderProps {
  /**
   * `over-hero` starts transparent (light text on the dark hero) and turns
   * into dark glass once the page is scrolled — the silver/gold mark only
   * reads on dark, so the scrolled state never sits on paper. Use `solid`
   * on pages that have no dark hero so the header starts as dark glass.
   */
  variant?: "over-hero" | "solid";
}

/** Contact is the button beside the list. */
const NAV_ITEMS = primaryNav.filter((item) => item.section !== "contact");

const SCROLL_THRESHOLD = 24;

/** Pixels scrolled in one direction before the header reacts. */
const HIDE_AFTER = 24;
const SHOW_AFTER = 8;

/** Milliseconds a jump to a section may take to start moving the page. */
const JUMP_START = 1000;
/**
 * Milliseconds without scrolling that mean the jump has landed. Long, because a
 * busy computer can pause for half a second in the middle of a jump.
 */
const JUMP_END = 700;

export function SiteHeader({ variant = "over-hero" }: SiteHeaderProps) {
  const t = useTranslations("A11y");
  const nav = useTranslations("Nav");
  const [scrolled, setScrolled] = useState(variant === "solid");
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (variant === "solid") return;

    const onScroll = () => setScrolled(window.scrollY > SCROLL_THRESHOLD);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [variant]);

  // Out of the way while reading down, back on the way up. React only renders
  // when `hidden` changes. Reduced motion and keyboard focus are handled by the
  // classes on <header>, so they win whatever is decided here.
  useEffect(() => {
    const root = document.documentElement;
    let lastY = window.scrollY;
    let lastHeight = window.innerHeight;
    /** Distance covered since the last change of direction. */
    let travel = 0;
    let jumpTimer: number | undefined;

    // While the page travels to a section the header stays, so it is there on
    // arrival: sections stop below it (`scroll-padding-top`).
    const holdFor = (delay: number) => {
      window.clearTimeout(jumpTimer);
      jumpTimer = window.setTimeout(() => {
        jumpTimer = undefined;
      }, delay);
    };
    const onJump = () => {
      travel = 0;
      setHidden(false);
      holdFor(JUMP_START);
    };
    const onClick = (event: MouseEvent) => {
      const link =
        event.target instanceof Element && event.target.closest<HTMLAnchorElement>("a[href]");
      if (link && link.hash) onJump();
    };

    const onScroll = () => {
      // Clamped, so the iOS bounce at either end is not read as scrolling.
      const max = Math.max(0, root.scrollHeight - window.innerHeight);
      const y = Math.min(Math.max(window.scrollY, 0), max);
      const delta = y - lastY;
      lastY = y;

      // A browser toolbar sliding in or out also moves the page.
      const resized = window.innerHeight !== lastHeight;
      lastHeight = window.innerHeight;

      if (jumpTimer !== undefined) holdFor(JUMP_END);
      if (y <= root.clientHeight) {
        travel = 0;
        setHidden(false);
        return;
      }
      if (jumpTimer !== undefined || resized) {
        travel = 0;
        return;
      }

      travel = travel * delta < 0 ? delta : travel + delta;
      if (travel > HIDE_AFTER) setHidden(true);
      else if (travel < -SHOW_AFTER) setHidden(false);
    };

    // A reload or a shared section link also moves the page after loading.
    holdFor(JUMP_START);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("popstate", onJump);
    // Capture: runs even if something on the page stops the click.
    window.addEventListener("click", onClick, { capture: true, passive: true });
    return () => {
      window.clearTimeout(jumpTimer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("popstate", onJump);
      window.removeEventListener("click", onClick, { capture: true });
    };
  }, []);

  // Close the overlay if the viewport grows past the desktop breakpoint while
  // it is open (otherwise body scroll stays locked behind the desktop nav).
  useEffect(() => {
    if (!menuOpen) return;
    const mediaQuery = window.matchMedia("(min-width: 1280px)");
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setMenuOpen(false);
    };
    mediaQuery.addEventListener("change", onChange);
    return () => mediaQuery.removeEventListener("change", onChange);
  }, [menuOpen]);

  // Next.js keeps the header of the other language mounted but hidden. Left open,
  // for example by the browser's back button, the menu would be there on return.
  useEffect(() => () => setMenuOpen(false), []);

  const solid = scrolled || variant === "solid";

  return (
    <>
      <header
        data-scrolled={solid}
        className={cn(
          "fixed inset-x-0 top-0 z-50 border-b [&_:focus-visible]:outline-gold-400 transition-[color,background-color,border-color,translate] duration-[300ms,300ms,300ms,400ms] ease-out-expo",
          // One surface with the open sectors panel.
          "has-[nav_[aria-expanded=true]]:bg-ink-950",
          // Moved, not removed: it stays in the tab order and returns for the
          // keyboard. A click also leaves focus behind, which must not hold it here.
          hidden && !menuOpen && "has-focus-visible:translate-y-0 motion-safe:-translate-y-full",
          solid
            ? "border-paper/10 bg-ink-950/85 text-paper backdrop-blur-md"
            : "border-transparent bg-transparent text-paper",
        )}
      >
        <Container className="flex h-16 items-center justify-between gap-6 md:h-20">
          <Link
            href="/"
            className="shrink-0 transition-opacity duration-fast hover:opacity-70"
          >
            <LogoMark />
          </Link>

          <nav aria-label={t("mainNavigation")} className="hidden xl:block">
            <DesktopNav items={NAV_ITEMS} sectorsMenu />
          </nav>

          <div className="flex items-center gap-3">
            <LocaleSwitcher label={t("localeSwitcherLabel")} className="hidden sm:inline-flex" />
            <Link
              href="/contact"
              className="hidden min-h-10 items-center border border-gold-400 px-5 text-small font-semibold text-gold-400 transition-colors duration-fast hover:bg-gold-400 hover:text-ink-950 sm:inline-flex"
            >
              {nav("contact")}
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-expanded={menuOpen}
              aria-haspopup="dialog"
              aria-label={t("openMenu")}
              className="rounded-full border border-current/30 p-2 transition-colors duration-fast hover:bg-current/10 xl:hidden"
            >
              <Menu aria-hidden="true" className="size-5" />
            </button>
          </div>
        </Container>
        <ScrollProgress />
      </header>

      <MobileNav open={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}
