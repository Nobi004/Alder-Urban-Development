"use client";

import { useCallback, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface GalleryItem {
  src: string;
  alt: string;
}

interface GalleryProps {
  items: readonly GalleryItem[];
  /** Accessible name for the region. */
  label: string;
  previousLabel: string;
  nextLabel: string;
  /** "Image {current} of {total}" with `{current}` / `{total}` placeholders. */
  statusTemplate: string;
  /** Rendered above the frame (e.g. the demo chip). */
  header?: React.ReactNode;
  className?: string;
}

/**
 * Keyboard-navigable stills filmstrip — the hospitality "visual tour".
 *
 * No auto-advance (motion is user-driven only): prev/next buttons are real
 * buttons with accessible names, arrow keys work while the region is
 * focused, and the status line announces the position. Images are laid out
 * with logical properties so the controls mirror correctly in RTL.
 */
export function Gallery({
  items,
  label,
  previousLabel,
  nextLabel,
  statusTemplate,
  header,
  className,
}: GalleryProps) {
  const [index, setIndex] = useState(0);
  const total = items.length;
  const item = items[index];

  const go = useCallback(
    (delta: number) => {
      setIndex((current) => (current + delta + total) % total);
    },
    [total],
  );

  if (!item) return null;

  return (
    <figure
      aria-label={label}
      className={cn("w-full", className)}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          go(-1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          go(1);
        }
      }}
    >
      {header}

      <div className="relative mt-5 overflow-hidden border border-white/10 bg-ink-900">
        <div className="relative aspect-[16/10] w-full sm:aspect-[16/9]">
          <Image
            key={item.src}
            src={item.src}
            alt={item.alt}
            fill
            sizes="(min-width: 1024px) 56vw, 100vw"
            className="object-cover"
          />
          {/* Legibility scrim for the controls */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-ink-950/85 to-transparent"
          />
        </div>

        <figcaption className="flex items-center justify-between gap-4 border-t border-white/10 px-4 py-3">
          <p
            aria-live="polite"
            className="text-[0.68rem] tracking-[0.18em] text-ink-300 uppercase tabular-nums rtl:tracking-normal"
          >
            {statusTemplate
              .replace("{current}", String(index + 1))
              .replace("{total}", String(total))}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label={previousLabel}
              className="grid size-9 place-items-center border border-white/15 text-paper transition-colors duration-fast ease-out-expo hover:border-gold-400 hover:text-gold-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-600"
            >
              <ArrowLeft aria-hidden="true" className="size-4 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label={nextLabel}
              className="grid size-9 place-items-center border border-white/15 text-paper transition-colors duration-fast ease-out-expo hover:border-gold-400 hover:text-gold-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-600"
            >
              <ArrowRight aria-hidden="true" className="size-4 rtl:rotate-180" />
            </button>
          </div>
        </figcaption>
      </div>
    </figure>
  );
}
