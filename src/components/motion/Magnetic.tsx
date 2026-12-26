"use client";

import { useRef, type ReactNode } from "react";
import { gsap } from "@/lib/motion/gsap";
import { DURATION, EASE, MEDIA } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";
import { cn } from "@/lib/utils/cn";

/** The soft spring back to rest. Only this effect overshoots. */
const SPRING = "elastic.out(1, 0.55)";

interface MagneticProps {
  /** One icon button. */
  children: ReactNode;
  className?: string;
  /** The furthest the button leans, in pixels. */
  strength?: number;
}

/**
 * Lets one icon button lean toward the mouse and spring back when it leaves.
 *
 * The outer span never moves, so it is what we measure and listen on. It keeps
 * the button's own size: a larger hit area would cover its neighbours.
 */
export function Magnetic({ children, className, strength = 6 }: MagneticProps) {
  const boxRef = useRef<HTMLSpanElement>(null);
  const leanRef = useRef<HTMLSpanElement>(null);

  useScopedGsap(
    () => {
      const box = boxRef.current;
      const lean = leanRef.current;
      if (!box || !lean) return;

      gsap.matchMedia().add(MEDIA.desktop, () => {
        // Created here, not in the handlers, so the context reverts them.
        const follow = { duration: DURATION.slow, ease: EASE.out };
        const xTo = gsap.quickTo(lean, "x", follow);
        const yTo = gsap.quickTo(lean, "y", follow);
        const clamp = gsap.utils.clamp(-1, 1);
        let spring: gsap.core.Tween | undefined;

        const onMove = (event: PointerEvent) => {
          if (event.pointerType !== "mouse") return;
          // Measured each time: the button may be inside a scene that moves.
          const { left, top, width, height } = box.getBoundingClientRect();
          if (!width || !height) return;
          const x = clamp(((event.clientX - left) / width) * 2 - 1) * strength;
          const y = clamp(((event.clientY - top) / height) * 2 - 1) * strength;

          if (spring) {
            // The spring moved the button, so tell the follow where it is now.
            spring.kill();
            spring = undefined;
            xTo(x, Number(gsap.getProperty(lean, "x")));
            yTo(y, Number(gsap.getProperty(lean, "y")));
          } else {
            xTo(x);
            yTo(y);
          }
        };

        const onLeave = (event: PointerEvent) => {
          if (event.pointerType !== "mouse") return;
          // Paused, not killed: the next move starts them again.
          xTo.tween.pause();
          yTo.tween.pause();
          spring?.kill();
          spring = gsap.to(lean, { x: 0, y: 0, duration: DURATION.reveal, ease: SPRING });
        };

        box.addEventListener("pointermove", onMove);
        box.addEventListener("pointerleave", onLeave);

        return () => {
          box.removeEventListener("pointermove", onMove);
          box.removeEventListener("pointerleave", onLeave);
          // Made in a handler, so the context does not know about it.
          spring?.kill();
          gsap.set(lean, { clearProps: "transform" });
        };
      });
    },
    { scope: boxRef, dependencies: [strength], revertOnUpdate: true },
  );

  return (
    <span ref={boxRef} className={cn("inline-block", className)}>
      {/* Moves in place of the button, so the button keeps its own transforms. */}
      <span ref={leanRef} className="block">
        {children}
      </span>
    </span>
  );
}
