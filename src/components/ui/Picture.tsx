import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

interface PictureProps {
  src: string;
  /** Empty when the text beside it already says the same. */
  alt: string;
  sizes: string;
  /** The frame: its shape and size. */
  className?: string;
  /** Lies over the picture and moves with it. */
  children?: ReactNode;
}

/** Only our own files go through the optimizer. It refuses hosts and query strings
 * it does not know, and an article picture can come from anywhere. */
const OWN_FILE = /^\/media\/[^?#]+$/;

/** A framed picture. Inside `Reveal` it drifts slowly as the page scrolls. */
export function Picture({ src, alt, sizes, className, children }: PictureProps) {
  return (
    <div className={cn("relative overflow-hidden bg-ink-900", className)}>
      <div data-picture className="absolute inset-0">
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          unoptimized={!OWN_FILE.test(src)}
          className="object-cover"
        />
        {children}
      </div>
    </div>
  );
}
