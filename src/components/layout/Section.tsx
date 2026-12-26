import type { HTMLAttributes, Ref } from "react";
import { cn } from "@/lib/utils/cn";

/** `light` and `sand` are the two ivory surfaces, `dark` the green-black one. */
export type Tone = "light" | "sand" | "dark";

interface SectionProps extends HTMLAttributes<HTMLElement> {
  /** Anchor id, e.g. `food-supply-chain`. */
  id: string;
  /** Id of the heading that labels this section. */
  labelledBy: string;
  tone: Tone;
  ref?: Ref<HTMLElement>;
}

/**
 * Semantic section landmark with the site's vertical rhythm. Its tone sets the
 * colours of everything inside: `text-fg`, `text-muted`, `border-line`,
 * `text-accent`.
 */
export function Section({ id, labelledBy, tone, className, ...props }: SectionProps) {
  return (
    <section
      id={id}
      data-tone={tone}
      aria-labelledby={labelledBy}
      className={cn("relative bg-surface py-20 text-fg md:py-32", className)}
      {...props}
    />
  );
}
