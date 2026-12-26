import type { ReactNode } from "react";
import { LineReveal } from "@/components/motion/LineReveal";
import { cn } from "@/lib/utils/cn";

interface SectionHeaderProps {
  /** Id of the heading, for the section's `labelledBy`. */
  id: string;
  lines: readonly string[];
  lead?: string;
  body?: string;
  /** A button under the copy. */
  action?: ReactNode;
  /** `split`: copy beside the headline. `stack`: below it. */
  layout?: "split" | "stack";
  className?: string;
}

/** The one way a section opens: a headline, then a short paragraph. */
export function SectionHeader({
  id,
  lines,
  lead,
  body,
  action,
  layout = "split",
  className,
}: SectionHeaderProps) {
  const split = layout === "split";
  const copy = Boolean(lead || body || action);

  return (
    <div className={cn(split && "grid gap-8 lg:grid-cols-12 lg:items-end lg:gap-12", className)}>
      <LineReveal
        as="h2"
        id={id}
        lines={lines.filter(Boolean)}
        className={cn(
          "font-display text-h2 font-normal tracking-display text-balance",
          split && "lg:col-span-7",
        )}
      />
      {copy && (
        <div className={cn("max-w-[34rem]", split ? "lg:col-span-5 lg:pb-2" : "mt-7")}>
          {lead && <p className="text-lead text-pretty">{lead}</p>}
          {body && <p className="mt-4 text-body text-pretty text-muted">{body}</p>}
          {action && <div className="mt-7">{action}</div>}
        </div>
      )}
    </div>
  );
}
