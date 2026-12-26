import type { ComponentProps, ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils/cn";

interface ButtonProps {
  /** A route or section of this site, or a full `mailto:`, `tel:` or web address. */
  href: ComponentProps<typeof Link>["href"];
  /** One `solid` button per view: it is the main action. */
  variant?: "solid" | "outline" | "text";
  children: ReactNode;
  className?: string;
}

const BASE =
  "group/button inline-flex items-center gap-3 text-small font-semibold transition-colors duration-base ease-out-expo";

const VARIANTS = {
  solid: "min-h-12 bg-gold-400 px-5 md:px-6 py-3 text-ink-950 hover:bg-paper",
  outline: "min-h-12 border border-fg/35 px-5 md:px-6 py-3 text-fg hover:border-fg hover:bg-fg/8",
  text: "min-h-11 text-fg underline decoration-accent decoration-1 underline-offset-8 hover:text-accent",
} as const;

/** A link that looks like a button. All calls to action use it. */
export function Button({ href, variant = "outline", children, className }: ButtonProps) {
  const classes = cn(BASE, VARIANTS[variant], className);
  const content = (
    <>
      {children}
      <ArrowRight
        aria-hidden="true"
        className="size-4 shrink-0 transition-[translate] duration-base ease-out-expo group-hover/button:translate-x-1 rtl:-scale-x-100 rtl:group-hover/button:-translate-x-1"
      />
    </>
  );

  if (typeof href === "string" && /^(mailto:|tel:|https?:)/.test(href)) {
    return (
      <a href={href} className={classes}>
        {content}
      </a>
    );
  }
  return (
    <Link href={href} className={classes}>
      {content}
    </Link>
  );
}
