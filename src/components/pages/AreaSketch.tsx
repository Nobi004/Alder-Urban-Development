interface AreaSketchProps {
  title: string;
  note: string;
  alt: string;
}

/**
 * A drawing in place of a map, for the sample address: invented streets and a
 * gold marker. It says that it is not a real map.
 */
export function AreaSketch({ title, note, alt }: AreaSketchProps) {
  return (
    <figure className="relative overflow-hidden bg-ink-900 text-paper">
      <svg
        viewBox="0 0 640 480"
        role="img"
        aria-label={alt}
        preserveAspectRatio="xMidYMid slice"
        className="block aspect-4/3 w-full"
      >
        <g fill="none" stroke="currentColor" strokeLinecap="round">
          <g className="text-paper/10" strokeWidth="2">
            <path d="M0 62H640M0 118H640M0 176H640M0 292H640M0 346H640M0 404H640" />
            <path d="M58 0V480M122 0V480M186 0V480M314 0V480M378 0V480M506 0V480M570 0V480" />
          </g>
          <g className="text-paper/25" strokeWidth="7">
            <path d="M0 234H640M250 0V480M442 0V480" />
          </g>
          <path
            className="text-paper/25"
            strokeWidth="11"
            d="M-10 420C120 380 190 340 260 262S420 90 650 40"
          />
        </g>
        <g className="text-pine/60" fill="currentColor">
          <rect x="66" y="126" width="112" height="42" />
          <rect x="386" y="300" width="48" height="96" />
          <rect x="514" y="126" width="48" height="98" />
        </g>
        <g className="text-gold-400" fill="currentColor">
          <circle cx="320" cy="205" r="34" opacity="0.18" className="motion-safe:animate-pulse" />
          <path d="M320 212c-13-17-20-27-20-37a20 20 0 0 1 40 0c0 10-7 20-20 37Z" />
          <circle cx="320" cy="174" r="7" className="fill-ink-900" />
        </g>
      </svg>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t border-paper/15 px-5 py-4">
        <span className="font-display text-h3">{title}</span>
        <span className="text-label text-paper/75">{note}</span>
      </figcaption>
    </figure>
  );
}
