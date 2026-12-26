"use client";

import { useRef } from "react";
import { gsap } from "@/lib/motion/gsap";
import { EASE, MEDIA, SCRUB } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";
import { cn } from "@/lib/utils/cn";

/**
 * A paragraph that turns from gold to its own colour word by word as the page
 * scrolls. Both colours are readable, so nobody has to wait for it.
 */
export function ReadingLight({ text, className }: { text: string; className?: string }) {
  const rootRef = useRef<HTMLParagraphElement>(null);

  useScopedGsap(
    () => {
      const root = rootRef.current;
      if (!root) return;
      gsap.matchMedia().add(MEDIA.any, () => {
        // Resolved by the browser, because GSAP cannot blend a CSS variable.
        const probe = document.createElement("span");
        probe.className = "text-accent";
        root.append(probe);
        const gold = getComputedStyle(probe).color;
        probe.remove();

        gsap.from(root.querySelectorAll("[data-word]"), {
          color: gold,
          ease: EASE.scrub,
          duration: 1,
          stagger: 0.5,
          scrollTrigger: { trigger: root, start: "top 80%", end: "bottom 45%", scrub: SCRUB },
        });
      });
    },
    { scope: rootRef, dependencies: [text], revertOnUpdate: true },
  );

  return (
    <p ref={rootRef} className={cn("text-pretty", className)}>
      {text.split(/(\s+)/).map((part, index) =>
        part.trim() ? (
          <span key={index} data-word>
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </p>
  );
}
