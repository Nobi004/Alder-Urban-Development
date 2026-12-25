import { cn } from "@/lib/utils/cn";

interface ScrollIndicatorProps {
  /** Localised cue, e.g. "Scroll" / "مرر للأسفل". */
  label: string;
  className?: string;
}

/**
 * Scroll cue: a short hairline with a gold segment travelling down it.
 *
 * Pure CSS (the keyframes live in `tokens.css` under `--animate-scroll-hairline`),
 * so it costs no JavaScript and is switched off by the global
 * `prefers-reduced-motion` guard. The whole thing is `aria-hidden` — it is a
 * visual affordance, not content, and announcing a bare "Scroll" to a screen
 * reader would just be noise.
 */
export function ScrollIndicator({ label, className }: ScrollIndicatorProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("flex items-center gap-4 select-none", className)}
    >
      <span className="tracking-label text-[0.6rem] font-medium text-paper/60">
        {label}
      </span>
      <span className="relative block h-14 w-px overflow-hidden bg-paper/20">
        <span className="absolute inset-x-0 top-0 h-1/2 bg-gold-400 animate-scroll-hairline in-data-[motion-paused]:[animation-play-state:paused]" />
      </span>
    </div>
  );
}
