"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { DesktopNav } from "./DesktopNav";
import { LocaleSwitcher } from "./LocaleSwitcher";

interface MobileNavProps {
  open: boolean;
  onClose: () => void;
}

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Full-screen navigation overlay for small viewports.
 *
 * Accessibility contract:
 *  - focus moves into the panel on open and is restored on close,
 *  - Tab cycles inside the panel (focus trap),
 *  - Escape closes it,
 *  - background scrolling is locked while open,
 *  - it is removed from the DOM (and therefore the accessibility tree) while
 *    closed, so no hidden focusable elements are ever left behind.
 */
export function MobileNav({ open, onClose }: MobileNavProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const t = useTranslations("A11y");

  useEffect(() => {
    if (!open) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();
    document.body.style.overflow = "hidden";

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
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
      previouslyFocused?.focus();
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={t("mainNavigation")}
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-40 flex flex-col bg-ink-950 text-paper xl:hidden"
        >
          <div className="flex items-center justify-between px-6 py-5">
            <span className="text-[0.7rem] tracking-[0.3em] uppercase opacity-60">
              {t("mainNavigation")}
            </span>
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
            className="flex flex-1 items-center overflow-y-auto px-6 py-6"
          >
            <DesktopNav
              className="flex-col items-start gap-6"
              itemClassName="text-2xl tracking-[0.06em] normal-case after:bottom-0"
              onNavigate={onClose}
            />
          </nav>

          <div className="border-t border-paper/15 px-6 py-6">
            <LocaleSwitcher label={t("localeSwitcherLabel")} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
