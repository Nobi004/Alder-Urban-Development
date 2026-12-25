"use client";

import { Fragment, useRef } from "react";
import { siteConfig } from "@/lib/config/site";
import { gsap } from "@/lib/motion/gsap";
import { EASE, MEDIA, SCRUB } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";

interface StatementFillProps {
  text: string;
  /** Type and colour. The effect only dims this colour, never changes it. */
  className?: string;
}

/** Opacity of a word the light has not reached yet. */
const PALE = 0.3;

/** Gap between word starts, as a share of one word's fade: about three overlap. */
const WORD_STEP = 0.35;

/**
 * A paragraph that lights up word by word as it scrolls up the screen, and
 * dims again on the way back.
 *
 * The server HTML is fully lit, so without JavaScript or with reduced motion
 * it is ordinary text. The words are plain inline spans with real spaces
 * between them: it wraps, copies and is read aloud as one sentence, with no
 * hidden duplicate needed.
 */
export function StatementFill({ text, className }: StatementFillProps) {
  const rootRef = useRef<HTMLParagraphElement>(null);

  useScopedGsap(
    () => {
      const root = rootRef.current;
      if (!root || root.children.length === 0) return;

      gsap.matchMedia().add(MEDIA.any, () => {
        gsap.fromTo(
          root.children,
          { opacity: PALE },
          {
            opacity: 1,
            ease: EASE.scrub,
            duration: 1,
            stagger: WORD_STEP,
            scrollTrigger: {
              trigger: root,
              // Both ends follow the paragraph's top, so its height and the
              // section's cannot delay the finish. `clamp` keeps them within
              // the page's scroll range, so the last word always lights.
              start: "clamp(top 85%)",
              end: "clamp(top 45%)",
              scrub: SCRUB,
            },
          },
        );
      });
    },
    { scope: rootRef, dependencies: [text], revertOnUpdate: true },
  );

  // The company name lights as one word. In Arabic it runs left to right inside
  // the sentence, so word by word the light would jump back across it.
  const words = text.match(new RegExp(`${siteConfig.name}|[^ ]+`, "g")) ?? [];

  return (
    <p ref={rootRef} className={className}>
      {words.map((word, index) => (
        <Fragment key={index}>
          {index > 0 && " "}
          <span>{word}</span>
        </Fragment>
      ))}
    </p>
  );
}
