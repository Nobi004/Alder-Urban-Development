"use client";

import { useRef } from "react";
import { gsap } from "@/lib/motion/gsap";
import { DURATION, EASE, MEDIA } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";

interface PointerGlowProps {
  /** Stacking only, e.g. a `z-` class that keeps the light below the copy. */
  className?: string;
}

/**
 * A soft gold light that trails the mouse across its parent section.
 *
 * Render it as a direct child of a positioned section. It is server-rendered
 * invisible and only wakes up under `MEDIA.desktop`.
 */
export function PointerGlow({ className = "" }: PointerGlowProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const lightRef = useRef<HTMLDivElement>(null);

  useScopedGsap(
    () => {
      const layer = layerRef.current;
      const light = lightRef.current;
      const section = layer?.parentElement;
      if (!layer || !light || !section) return;

      gsap.matchMedia().add(MEDIA.desktop, () => {
        // Created here, not in the handlers, so the context reverts them.
        const follow = { duration: DURATION.reveal, ease: EASE.out };
        const xTo = gsap.quickTo(light, "x", follow);
        const yTo = gsap.quickTo(light, "y", follow);
        const fadeTo = gsap.quickTo(light, "opacity", {
          duration: DURATION.slow,
          ease: EASE.out,
        });

        let rect = layer.getBoundingClientRect();
        let inside = false;
        let clientX = 0;
        let clientY = 0;

        const onMove = (event: PointerEvent) => {
          if (event.pointerType !== "mouse") return;
          clientX = event.clientX;
          clientY = event.clientY;

          if (inside) {
            xTo(clientX - rect.left);
            yTo(clientY - rect.top);
            return;
          }

          inside = true;
          rect = layer.getBoundingClientRect();
          const x = clientX - rect.left;
          const y = clientY - rect.top;
          // Fully faded out: start under the cursor instead of sweeping in
          // from wherever the light was last seen.
          if (Number(gsap.getProperty(light, "opacity")) === 0) {
            xTo(x, x);
            yTo(y, y);
          } else {
            xTo(x);
            yTo(y);
          }
          fadeTo(1);
        };

        const onLeave = (event: PointerEvent) => {
          if (event.pointerType !== "mouse") return;
          inside = false;
          fadeTo(0);
        };

        // The section moves under a still cursor, with no pointermove to say so.
        const onShift = () => {
          if (!inside) return;
          const { left, top } = rect;
          rect = layer.getBoundingClientRect();
          // Undo the section's movement at once; only the mouse gets the lag.
          const x = Number(gsap.getProperty(light, "x"));
          const y = Number(gsap.getProperty(light, "y"));
          xTo(clientX - rect.left, x + left - rect.left);
          yTo(clientY - rect.top, y + top - rect.top);
        };

        section.addEventListener("pointermove", onMove);
        section.addEventListener("pointerleave", onLeave);
        window.addEventListener("scroll", onShift, { passive: true });
        window.addEventListener("resize", onShift);

        return () => {
          section.removeEventListener("pointermove", onMove);
          section.removeEventListener("pointerleave", onLeave);
          window.removeEventListener("scroll", onShift);
          window.removeEventListener("resize", onShift);
        };
      });
    },
    { scope: layerRef },
  );

  return (
    // The blend sits on the layer: a z-index here isolates its children, so a
    // blend on the light itself would never reach the film behind.
    <div
      ref={layerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden mix-blend-screen ${className}`}
    >
      {/* Physical left/top on purpose: pointer coordinates start at the left in
          Arabic too. The negative margins centre the light on its x/y. */}
      <div
        ref={lightRef}
        className="absolute top-0 left-0 -mt-[22rem] -ml-[22rem] size-[44rem] rounded-full opacity-0 will-change-transform"
        style={{
          background:
            "radial-gradient(closest-side, color-mix(in oklab, var(--color-gold-500) 20%, transparent), color-mix(in oklab, var(--color-gold-500) 7%, transparent) 50%, transparent)",
        }}
      />
    </div>
  );
}
