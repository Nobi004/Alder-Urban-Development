interface ClipProps {
  src: string;
  /** A tall version for phones. */
  phoneSrc?: string;
  loop?: boolean;
}

/** The moving half of a shot. `src/lib/motion/clip.ts` loads and starts it. */
export function Clip({ src, phoneSrc, loop }: ClipProps) {
  return (
    <video
      data-src={src}
      data-phone-src={phoneSrc}
      className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-base"
      muted
      loop={loop}
      playsInline
      preload="none"
      aria-hidden="true"
      tabIndex={-1}
    />
  );
}
