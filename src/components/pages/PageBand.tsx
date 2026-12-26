import type { ReactNode } from "react";
import { Container } from "@/components/layout/Container";
import { SplitReveal } from "@/components/motion/SplitReveal";
import { cn } from "@/lib/utils/cn";

interface PageBandProps {
  id: string;
  title: string;
  breadcrumb: ReactNode;
  /** Facts under the title: a date, a place. */
  children?: ReactNode;
  className?: string;
}

/** The top of a page made for reading: its title on the dark, no picture. */
export function PageBand({ id, title, breadcrumb, children, className }: PageBandProps) {
  return (
    <div data-tone="dark" className={cn("bg-ink-950 pt-32 pb-12 text-paper md:pt-44 md:pb-16", className)}>
      <Container>
        <div className="motion-fade">{breadcrumb}</div>
        <SplitReveal
          as="h1"
          by="word"
          id={id}
          lines={[title]}
          className="mt-5 max-w-[56rem] font-display text-h1 font-normal tracking-display text-balance wrap-break-word"
        />
        {children}
      </Container>
    </div>
  );
}
