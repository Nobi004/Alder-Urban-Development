import type { ElementType, HTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

interface LineRevealProps extends HTMLAttributes<HTMLElement> {
  /** One entry per authored line — line breaks are decided by the copy, never measured at runtime. */
  lines: readonly string[];
  /** Heading level or element. Defaults to `span`. */
  as?: ElementType;
}

/**
 * Typography built for masked reveals.
 *
 * Each line is wrapped in its own `overflow-hidden` mask and revealed by
 * animating the *inner* span (`[data-line]`), while scroll choreography moves
 * the *outer* wrapper (`[data-line-wrap]`). Because the two effects target
 * different elements they can never fight over the same transform — which is
 * what makes a load reveal and a scrub safe to run on the same headline.
 *
 * Authoring lines as data (rather than splitting the DOM at runtime) keeps the
 * markup identical on server and client, works for Arabic without any
 * Latin-specific assumptions, and never causes a hydration mismatch.
 */
export function LineReveal({
  lines,
  as: Tag = "span",
  className,
  ...rest
}: LineRevealProps) {
  return (
    <Tag className={cn("wrap-break-word", className)} {...rest}>
      {lines.map((line, index) => (
        <span
          key={index}
          data-line-wrap
          /*
           * Padding-bottom sits *inside* the clip region (overflow clips at
           * the padding box), so Arabic descenders and Latin swashes are not
           * shaved off by the mask; the negative margin keeps the line box
           * metric unchanged.
           */
          className="-mb-[0.16em] block overflow-hidden pb-[0.16em]"
        >
          <span data-line className="block will-change-transform">
            {line}
          </span>
        </span>
      ))}
    </Tag>
  );
}
