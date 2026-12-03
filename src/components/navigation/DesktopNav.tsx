"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { primaryNav } from "@/lib/config/site";
import { cn } from "@/lib/utils/cn";

interface DesktopNavProps {
  /** Classes for the list container. */
  className?: string;
  /** Classes merged into each link — lets the mobile overlay restyle items. */
  itemClassName?: string;
  /** Called after a link is activated — used to close the mobile overlay. */
  onNavigate?: () => void;
}

/**
 * Primary navigation list. Items are anchors into the homepage for the
 * foundation build; when sector pages exist they become real routes by
 * changing only `primaryNav` in `src/lib/config/site.ts`.
 *
 * The underline grows from the inline start edge, so it reads correctly in
 * both directions.
 */
export function DesktopNav({ className, itemClassName, onNavigate }: DesktopNavProps) {
  const t = useTranslations("Nav");

  return (
    <ul className={cn("flex items-center gap-5 xl:gap-7", className)}>
      {primaryNav.map((item) => (
        <li key={item.section}>
          <Link
            href={{ pathname: "/", hash: item.hash }}
            onClick={onNavigate}
            className={cn(
              "relative inline-block py-1 text-[0.74rem] font-medium tracking-[0.12em] whitespace-nowrap uppercase transition-opacity duration-fast ease-out-expo after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-base after:ease-out-expo hover:after:scale-x-100 hover:opacity-70 rtl:after:origin-right",
              itemClassName,
            )}
          >
            {t(item.labelKey)}
          </Link>
        </li>
      ))}
    </ul>
  );
}
