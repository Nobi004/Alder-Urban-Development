"use client";

import { useEffect, useState } from "react";
import { Menu } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { MobileNav } from "@/components/navigation/MobileNav";
import { DesktopNav } from "@/components/navigation/DesktopNav";
import { LocaleSwitcher } from "@/components/navigation/LocaleSwitcher";
import { LogoMark } from "@/components/ui/LogoMark";
import { Container } from "@/components/layout/Container";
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

const SCROLL_THRESHOLD = 24;

export function SiteHeader({ variant = "over-hero" }: SiteHeaderProps) {
  const t = useTranslations("A11y");
  const [scrolled, setScrolled] = useState(variant === "solid");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (variant === "solid") return;

    const onScroll = () => setScrolled(window.scrollY > SCROLL_THRESHOLD);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [variant]);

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

  const solid = scrolled || variant === "solid";

  return (
    <>
      <header
        data-scrolled={solid}
        className={cn(
          "fixed inset-x-0 top-0 z-50 border-b transition-colors duration-base ease-out-expo",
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
            <DesktopNav />
          </nav>

          <div className="flex items-center gap-3">
            <LocaleSwitcher label={t("localeSwitcherLabel")} className="hidden sm:inline-flex" />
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
      </header>

      <MobileNav open={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}
