import { Section } from "@/components/layout/Section";
import { Container } from "@/components/layout/Container";
import { cn } from "@/lib/utils/cn";

interface SectionShellProps {
  id: string;
  /** 1-based position, rendered as an editorial index. */
  index: number;
  title: string;
  placeholder: string;
}

/**
 * Placeholder frame for a homepage section.
 *
 * It exists to lock the *architecture* — anchor id, landmark semantics,
 * heading hierarchy, index and rhythm — without inventing content. Real
 * copy, media and scroll choreography replace the body of each shell in the
 * next milestone; the outer contract stays the same.
 */
export function SectionShell({ id, index, title, placeholder }: SectionShellProps) {
  const headingId = `${id}-title`;

  return (
    <Section
      id={id}
      labelledBy={headingId}
      className={cn(index % 2 === 0 ? "bg-paper" : "bg-paper-dim")}
    >
      <Container>
        <div className="flex items-center gap-6">
          <span className="font-display text-sm font-medium tracking-[0.3em] text-brass-500">
            {String(index).padStart(2, "0")}
          </span>
          <span aria-hidden="true" className="h-px flex-1 bg-ink-100" />
        </div>

        <h2
          id={headingId}
          className="mt-10 max-w-4xl font-display text-[clamp(2rem,5vw,4rem)] leading-[1.05] font-light"
        >
          {title}
        </h2>

        <p className="mt-6 max-w-md text-sm leading-relaxed text-ink-500">
          {placeholder}
        </p>
      </Container>
    </Section>
  );
}
