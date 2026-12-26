"use client";

import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { sectorNav, sectorOpenings } from "@/lib/config/site";
import { cn } from "@/lib/utils/cn";

/** Milliseconds the pointer may be outside, on its way to the panel. */
const GRACE = 180;
/** Pixels the page may move before the open panel closes. */
const SCROLL_AWAY = 60;

/**
 * The sectors in the header: a button that opens a panel below the header with
 * a picture of each. Opens on click, Enter or Space, and when pointed at with a
 * mouse. Escape, a click elsewhere, leaving it or scrolling on closes it.
 */
export function SectorsMenu() {
  const t = useTranslations("Nav");
  const pathname = usePathname();
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const [open, setOpen] = useState(false);
  /** Opened by pointing: the click that follows must not close it again. */
  const hoveredRef = useRef(false);

  const close = () => {
    window.clearTimeout(timerRef.current);
    hoveredRef.current = false;
    setOpen(false);
  };
  const onEnter = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    window.clearTimeout(timerRef.current);
    if (!open) hoveredRef.current = true;
    setOpen(true);
  };
  const onLeave = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    timerRef.current = window.setTimeout(close, GRACE);
  };
  const onClick = () => {
    if (open && !hoveredRef.current) return close();
    hoveredRef.current = false;
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const from = window.scrollY;
    const shut = () => {
      hoveredRef.current = false;
      setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (rootRef.current?.contains(document.activeElement)) buttonRef.current?.focus();
      shut();
    };
    const onPointerDown = (event: Event) => {
      if (!rootRef.current?.contains(event.target as Node)) shut();
    };
    const onScroll = () => {
      if (Math.abs(window.scrollY - from) > SCROLL_AWAY) shut();
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("scroll", onScroll);
    };
  }, [open]);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  return (
    <div
      ref={rootRef}
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
      onBlur={(event) => {
        // Tabbed out of the menu. A click on nothing has no related target.
        if (event.relatedTarget && !rootRef.current?.contains(event.relatedTarget)) close();
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={onClick}
        className={cn(
          "flex cursor-pointer items-center gap-1.5 py-1 text-small font-medium",
          pathname.startsWith("/sectors/") && "text-gold-400",
        )}
      >
        {t("sectors")}
        <ChevronDown
          aria-hidden="true"
          className={cn("size-4 transition-[rotate] duration-base", open && "rotate-180")}
        />
      </button>

      {open && (
        // Starts at the header's lower edge, so the pointer never crosses a gap.
        <div
          id={panelId}
          className="motion-drop absolute inset-x-0 top-full border-b border-paper/15 bg-ink-950 text-paper"
        >
          {/* Bridges the header between the button and the panel. */}
          <span aria-hidden="true" className="absolute inset-x-0 bottom-full h-6" />
          <ul className="mx-auto grid w-full max-w-[80rem] grid-cols-3 gap-6 px-16 py-8">
            {sectorNav.map((item) => {
              const current = item.href === pathname;
              return (
                <li key={item.section}>
                  <Link
                    href={item.href}
                    onClick={close}
                    aria-current={current ? "page" : undefined}
                    className="group/sector block"
                  >
                    <span className="relative block aspect-video overflow-hidden bg-ink-900">
                      <Image
                        src={sectorOpenings[item.section].wide.poster}
                        alt=""
                        fill
                        sizes="24rem"
                        className="object-cover transition-[scale] duration-slow ease-out-expo group-hover/sector:scale-105"
                      />
                    </span>
                    <span
                      className={cn(
                        "mt-4 flex items-center justify-between gap-4 font-display text-h3 transition-colors duration-fast group-hover/sector:text-gold-400",
                        current && "text-gold-400",
                      )}
                    >
                      {t(item.labelKey)}
                      <span
                        aria-hidden="true"
                        className="h-px w-8 shrink-0 bg-gold-400 transition-[width] duration-slow ease-out-expo group-hover/sector:w-14"
                      />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
