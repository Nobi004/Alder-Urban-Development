import { cn } from "@/lib/utils/cn";

interface DemoLabelProps {
  /** Already-translated label text (`Demo.label`). */
  text: string;
  className?: string;
}

/**
 * The consent chip every illustrative block wears.
 *
 * "Concept Preview — Illustrative Demo Content" must be present wherever
 * sample content could be mistaken for real company information, so this
 * component is the single rendering point: one message key, one visual
 * treatment, logical properties only (RTL-safe).
 */
export function DemoLabel({ text, className }: DemoLabelProps) {
  return (
    <span
      data-scene-chip
      className={cn(
        "inline-flex max-w-full items-center gap-2 rounded-full border border-gold-400/35 bg-ink-950/60 px-3.5 py-1.5",
        "text-[0.6rem] leading-snug font-medium tracking-[0.16em] text-gold-400 uppercase",
        "backdrop-blur-sm rtl:tracking-normal",
        className,
      )}
    >
      <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-gold-400" />
      <span className="break-words">{text}</span>
    </span>
  );
}
