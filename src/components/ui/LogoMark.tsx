import { siteConfig } from "@/lib/config/site";
import { cn } from "@/lib/utils/cn";

interface LogoMarkProps {
  className?: string;
  /** Colour tone is inherited from the parent so the wordmark works on light and dark surfaces. */
  compact?: boolean;
}

/**
 * PLACEHOLDER WORDMARK.
 *
 * The authoritative Alder logo has not been supplied yet. This renders the
 * brand name as type only — it deliberately does not imitate or invent a
 * graphic mark. Drop the real asset into `public/brand/` and replace the
 * markup in this single component when it arrives.
 */
export function LogoMark({ className, compact = false }: LogoMarkProps) {
  const [first, ...rest] = siteConfig.name.split(" ");

  return (
    <span
      dir="ltr"
      className={cn(
        "inline-flex flex-col gap-0.5 text-start uppercase",
        className,
      )}
    >
      <span className="font-latin-display text-[1.3rem] leading-none font-medium tracking-[0.2em]">
        {first}
      </span>
      {!compact && (
        <span className="text-[0.55rem] leading-none tracking-[0.4em] opacity-70">
          {rest.join(" ")}
        </span>
      )}
    </span>
  );
}
