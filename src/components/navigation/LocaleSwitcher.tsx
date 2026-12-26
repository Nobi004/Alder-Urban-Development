"use client";

import { useLocale } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { LOCALE_SWITCH } from "@/components/motion/PageFade";
import { siteConfig } from "@/lib/config/site";
import { cn } from "@/lib/utils/cn";

/** Asks `PageFade` to cross-fade this navigation. */
const FADE_TYPES = [LOCALE_SWITCH];

interface LocaleSwitcherProps {
  className?: string;
  /** Localised accessible label for the group. */
  label: string;
  /** Called after a language is chosen. Closes the phone menu. */
  onNavigate?: () => void;
}

/**
 * EN / AR switcher rendered as real links, so it works without JavaScript and
 * supports middle-click / open-in-new-tab. It keeps the current pathname and
 * swaps only the locale prefix.
 *
 * The active language is signalled with `aria-current` plus weight and an
 * underline — no background colour, so it reads correctly whether the header
 * is transparent over the hero or solid on paper.
 */
export function LocaleSwitcher({ className, label, onNavigate }: LocaleSwitcherProps) {
  const locale = useLocale();
  const pathname = usePathname();

  return (
    <div
      role="group"
      aria-label={label}
      className={cn("inline-flex items-center gap-1", className)}
    >
      {routing.locales.map((candidate) => {
        const active = candidate === locale;
        return (
          <Link
            key={candidate}
            href={pathname}
            locale={candidate}
            hrefLang={candidate}
            lang={candidate}
            transitionTypes={FADE_TYPES}
            // Both languages share one layout, so the visitor keeps their place.
            scroll={false}
            onClick={onNavigate}
            aria-current={active ? "true" : undefined}
            className={cn(
              // The name of a language is written in its own typeface.
              candidate === "ar" && "font-arabic",
              "rounded-sm px-2 py-1 text-label font-semibold transition-colors duration-fast ease-out-expo",
              active
                ? "underline decoration-1 underline-offset-4"
                : // Dimmed by colour, not opacity, which would dim the focus ring too.
                  "text-current/75 hover:text-current",
            )}
          >
            {siteConfig.localeNames[candidate]}
          </Link>
        );
      })}
    </div>
  );
}
