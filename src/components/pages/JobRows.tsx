import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { Job } from "@/lib/content";

/** Open roles, one row each, leading to their pages. */
export function JobRows({ jobs, labelledBy }: { jobs: readonly Job[]; labelledBy: string }) {
  return (
    <ul aria-labelledby={labelledBy} className="border-b border-line">
      {jobs.map((job) => (
        <li key={job.id} className="group/job relative border-t border-line">
          <span
            aria-hidden="true"
            className="absolute inset-x-0 -top-px h-px origin-left scale-x-0 bg-gold-500 transition-[scale] duration-slow ease-out-expo group-focus-within/job:scale-x-100 group-hover/job:scale-x-100 rtl:origin-right"
          />
          <Link
            href={`/careers/${encodeURIComponent(job.id)}`}
            className="flex items-center justify-between gap-6 py-5"
          >
            <span className="grid flex-1 gap-1 md:grid-cols-[1fr_auto] md:items-baseline md:gap-8">
              <span className="font-display text-h3 wrap-break-word transition-colors duration-fast group-hover/job:text-accent">
                {job.title}
              </span>
              <span className="text-small text-muted">
                {[job.department, job.location].filter(Boolean).join(" · ")}
              </span>
            </span>
            <ArrowRight
              aria-hidden="true"
              className="size-5 shrink-0 text-accent transition-[translate] duration-base ease-out-expo group-hover/job:translate-x-1 rtl:-scale-x-100 rtl:group-hover/job:-translate-x-1"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
