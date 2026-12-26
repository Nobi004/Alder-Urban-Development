"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { primaryNav, sectorNav, type NavItem } from "@/lib/config/site";
import { cn } from "@/lib/utils/cn";
import { SectorsMenu } from "./SectorsMenu";

interface DesktopNavProps {
  /** Defaults to the whole primary navigation. */
  items?: readonly NavItem[];
  /** Classes for the list container. */
  className?: string;
  /** Classes merged into each link — lets the mobile overlay restyle items. */
  itemClassName?: string;
  /** Called after a link is activated — used to close the mobile overlay. */
  onNavigate?: () => void;
  /** Gathers the sectors in one menu with pictures, instead of three links. */
  sectorsMenu?: boolean;
}

/** Both copies travel together: one label height plus the mask's padding. */
const ROLL =
  "transition-[translate] duration-base ease-out-expo group-hover/link:translate-y-[calc(-100%-0.5em)] group-focus-visible/link:translate-y-[calc(-100%-0.5em)]";

/**
 * On hover or keyboard focus the label slides up out of a mask while a copy
 * follows from below. Tailwind limits `hover` to devices that can hover, so a
 * tap never starts it.
 *
 * It moves inner spans only: the mobile menu animates the <li> and the <a>.
 */
export function RollingLabel({ children }: { children: string }) {
  return (
    /*
     * The padding gives dots and descenders room inside the mask; the negative
     * margin takes the same space back, so the link keeps its size. `clip`,
     * not `hidden`: it cannot be scrolled, and the sides stay open.
     */
    <span className="relative -my-[0.25em] block overflow-y-clip py-[0.25em]">
      <span className={cn("block", ROLL)}>{children}</span>
      {/*
       * Drawn by CSS inside a hidden span, so the label is in the page once
       * for screen readers, text selection and search. As wide as the real
       * label, so a long one wraps at the same place.
       */}
      <span
        aria-hidden="true"
        data-label={children}
        className={cn(
          "pointer-events-none absolute inset-x-0 top-[calc(100%+0.25em)] block select-none before:content-[attr(data-label)]",
          ROLL,
        )}
      />
    </span>
  );
}

/**
 * Primary navigation list. Where an item leads is set by `primaryNav` in
 * `src/lib/config/site.ts`.
 *
 * The underline grows from the inline start edge, so it reads correctly in
 * both directions.
 */
export function DesktopNav({
  items = primaryNav,
  className,
  itemClassName,
  onNavigate,
  sectorsMenu = false,
}: DesktopNavProps) {
  const t = useTranslations("Nav");
  const pathname = usePathname();
  const isSector = (item: NavItem) => sectorNav.some(({ section }) => section === item.section);

  return (
    <ul className={cn("flex items-center gap-5 xl:gap-7", className)}>
      {items.map((item) => {
        if (sectorsMenu && isSector(item)) {
          return item.section === sectorNav[0].section ? (
            <li key="sectors">
              <SectorsMenu />
            </li>
          ) : null;
        }
        const current = item.href === pathname;
        // An article still belongs to News, a role to Careers.
        const active = current || pathname.startsWith(`${item.href}/`);
        return (
          <li key={item.section}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={current ? "page" : undefined}
              className={cn(
                "group/link relative inline-block py-1 text-small font-medium whitespace-nowrap after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-base after:ease-out-expo hover:after:scale-x-100 focus-visible:after:scale-x-100 rtl:after:origin-right",
                active && "text-gold-400 after:scale-x-100",
                itemClassName,
              )}
            >
              <RollingLabel>{t(item.labelKey)}</RollingLabel>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
