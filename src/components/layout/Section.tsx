import type { HTMLAttributes, Ref } from "react";
import { cn } from "@/lib/utils/cn";

interface SectionProps extends HTMLAttributes<HTMLElement> {
  /** Anchor id, e.g. `food-supply-chain`. */
  id: string;
  /** Id of the heading that labels this section. */
  labelledBy: string;
  /**
   * React 19 passes `ref` as an ordinary prop. Sections double as GSAP scopes
   * and ScrollTrigger anchors, so they need a handle on their own DOM node.
   */
  ref?: Ref<HTMLElement>;
}

/**
 * Semantic section landmark with the site's vertical rhythm.
 * Spacing is expressed with logical properties so RTL inherits it correctly.
 */
export function Section({ id, labelledBy, className, ...props }: SectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cn("relative scroll-mt-20 py-24 md:py-36", className)}
      {...props}
    />
  );
}
