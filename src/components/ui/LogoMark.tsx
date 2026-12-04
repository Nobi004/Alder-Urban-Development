import Image from "next/image";
import { siteConfig } from "@/lib/config/site";
import { cn } from "@/lib/utils/cn";

interface LogoMarkProps {
  /** Extra classes for the image; overrides the default header sizing. */
  className?: string;
  /** Icon-only crop (skyline, sun, swoosh) instead of the full stacked lockup. */
  compact?: boolean;
}

/**
 * The Alder mark, rebuilt as vector SVG from the supplied logo artwork.
 *
 * The silver + gold artwork reads only on dark surfaces — the header's dark
 * glass and the black footer. SVG sources are served unoptimized (Next skips
 * the image optimizer when `src` ends with `.svg`), so the metallic
 * gradients stay crisp at every size.
 *
 * The default size suits the header; the footer passes a larger `className`.
 * To swap in official artwork, replace the files in `public/brand/` — no
 * component change is needed while the names match.
 *
 * `dir="ltr"` keeps the Latin lockup correctly ordered inside the RTL page.
 */
export function LogoMark({ className, compact = false }: LogoMarkProps) {
  return (
    <span dir="ltr" className="inline-flex">
      <Image
        src={compact ? "/brand/alder-logo-icon.svg" : "/brand/alder-logo.svg"}
        alt={siteConfig.name}
        width={360}
        height={compact ? 180 : 300}
        className={cn(
          "h-11 w-auto sm:h-12 md:h-14",
          compact && "h-10 sm:h-11 md:h-12",
          className,
        )}
      />
    </span>
  );
}
