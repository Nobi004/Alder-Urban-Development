"use client";

import { useRef } from "react";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { Link } from "@/i18n/navigation";
import { gsap } from "@/lib/motion/gsap";
import { EASE, MEDIA, SCRUB } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";

interface NextSectorProps {
  href: string;
  label: string;
  name: string;
  picture: string;
}

/** The way on: a window onto the next sector that opens to the whole screen. */
export function NextSector({ href, label, name, picture }: NextSectorProps) {
  const rootRef = useRef<HTMLAnchorElement>(null);

  useScopedGsap(
    () => {
      const root = rootRef.current;
      if (!root) return;
      gsap.matchMedia().add(MEDIA.any, () => {
        gsap
          .timeline({
            defaults: { ease: EASE.scrub, duration: 1 },
            scrollTrigger: { trigger: root, start: "top bottom", end: "top 25%", scrub: SCRUB },
          })
          .fromTo(
            "[data-window]",
            { clipPath: "inset(16% 12% 16% 12%)" },
            { clipPath: "inset(0% 0% 0% 0%)" },
            0,
          )
          .fromTo("[data-view]", { scale: 1.3 }, { scale: 1 }, 0);
      });
    },
    { scope: rootRef },
  );

  return (
    <Link
      ref={rootRef}
      href={href}
      data-tone="dark"
      className="group/next relative flex min-h-[72svh] items-end overflow-clip bg-ink-950 text-paper focus-visible:-outline-offset-8"
    >
      <span data-window className="absolute inset-0 overflow-hidden">
        <span data-view className="absolute inset-0">
          <Image
            src={picture}
            alt=""
            fill
            sizes="100vw"
            className="object-cover transition-[scale] duration-slow ease-out-expo group-hover/next:scale-105"
          />
        </span>
        <span className="absolute inset-0 bg-linear-to-t from-ink-950/95 via-ink-950/45 to-ink-950/20" />
      </span>
      <Container className="relative py-12 md:py-16">
        <span className="block text-small font-semibold text-gold-400">{label}</span>
        <span className="mt-3 flex items-center justify-between gap-8">
          <span className="font-display text-h1 tracking-display wrap-break-word">{name}</span>
          <ArrowRight
            aria-hidden="true"
            className="size-10 shrink-0 text-gold-400 transition-[translate] duration-base ease-out-expo group-hover/next:translate-x-2 md:size-14 rtl:-scale-x-100 rtl:group-hover/next:-translate-x-2"
          />
        </span>
      </Container>
    </Link>
  );
}
