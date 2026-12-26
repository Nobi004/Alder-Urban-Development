"use client";

import { useRef } from "react";
import { gsap } from "@/lib/motion/gsap";
import { DURATION, EASE, MEDIA } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";

const TARGET = "[data-cursor-label-target]";
const CONTROLS = "a, button, input, select, textarea, [role='button']";

/** Pixels between the cursor and the label, so the cursor stays visible. */
const GAP = 18;

interface CursorLabelProps {
  text: string;
}

/**
 * A small gold label, e.g. "Drag", that follows the mouse over a gallery.
 *
 * Render it beside the gallery in a positioned wrapper. It shows only over the
 * element marked `data-cursor-label-target` in that wrapper, and hides while a
 * mouse button is down. It is server-rendered invisible.
 */
export function CursorLabel({ text }: CursorLabelProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);

  useScopedGsap(
    () => {
      const layer = layerRef.current;
      const label = labelRef.current;
      const parent = layer?.parentElement;
      if (!layer || !label || !parent) return;

      gsap.matchMedia().add(MEDIA.desktop, () => {
        gsap.set(label, { scale: 0, opacity: 1 });

        // Created here, not in the handlers, so the context reverts them.
        const follow = { duration: DURATION.slow, ease: EASE.out };
        const xTo = gsap.quickTo(label, "x", follow);
        const yTo = gsap.quickTo(label, "y", follow);
        // quickTo cannot drive the `scale` shorthand.
        const grow = { duration: DURATION.base, ease: EASE.out };
        const scaleXTo = gsap.quickTo(label, "scaleX", grow);
        const scaleYTo = gsap.quickTo(label, "scaleY", grow);

        let rect = layer.getBoundingClientRect();
        let size = label.offsetWidth;
        let shown = false;
        let clientX = 0;
        let clientY = 0;

        /** Beside the cursor, on the other side of it where there is no room. */
        const place = (cursor: number, room: number) => {
          const after = cursor + GAP;
          const spot = after + size > room ? cursor - GAP - size : after;
          return Math.max(0, Math.min(spot, room - size));
        };

        const hide = () => {
          if (!shown) return;
          shown = false;
          scaleXTo(0);
          scaleYTo(0);
        };

        // One handler for every event: the event itself says what is under the
        // mouse and whether a button is down.
        const onPointer = (event: PointerEvent) => {
          if (event.pointerType !== "mouse") return;
          const target = event.target instanceof Element ? event.target : null;
          // Looked up each time: the gallery may add the attribute late.
          const area = target?.closest(TARGET);
          if (event.buttons || !area || !parent.contains(area) || target?.closest(CONTROLS)) {
            hide();
            return;
          }

          clientX = event.clientX;
          clientY = event.clientY;
          if (!shown) {
            rect = layer.getBoundingClientRect();
            size = label.offsetWidth;
          }
          const x = place(clientX - rect.left, rect.width);
          const y = place(clientY - rect.top, rect.height);

          if (shown) {
            xTo(x);
            yTo(y);
            return;
          }
          shown = true;
          // As good as gone: start at the cursor instead of sweeping in from
          // wherever the label was last seen.
          if (Number(gsap.getProperty(label, "scaleX")) < 0.05) {
            xTo(x, x);
            yTo(y, y);
          } else {
            xTo(x);
            yTo(y);
          }
          scaleXTo(1);
          scaleYTo(1);
        };

        const onLeave = (event: PointerEvent) => {
          if (event.pointerType === "mouse") hide();
        };

        // The gallery moves under a still cursor, with no pointermove to say so.
        const onShift = () => {
          if (!shown) return;
          const { left, top } = rect;
          rect = layer.getBoundingClientRect();
          // Undo the gallery's movement at once; only the mouse gets the lag.
          const x = Number(gsap.getProperty(label, "x"));
          const y = Number(gsap.getProperty(label, "y"));
          xTo(place(clientX - rect.left, rect.width), x + left - rect.left);
          yTo(place(clientY - rect.top, rect.height), y + top - rect.top);
        };

        const events = ["pointerover", "pointermove", "pointerdown", "pointerup"] as const;
        // Capture, so the gallery's drag code cannot swallow a press first.
        events.forEach((name) => parent.addEventListener(name, onPointer, true));
        parent.addEventListener("pointerleave", onLeave);
        window.addEventListener("scroll", onShift, { passive: true });
        window.addEventListener("resize", onShift);

        return () => {
          events.forEach((name) => parent.removeEventListener(name, onPointer, true));
          parent.removeEventListener("pointerleave", onLeave);
          window.removeEventListener("scroll", onShift);
          window.removeEventListener("resize", onShift);
        };
      });
    },
    { scope: layerRef },
  );

  return (
    // Absolute, not fixed: a blurred panel around it would capture `fixed`.
    // The clip keeps the label from ever widening the page.
    <div
      ref={layerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
    >
      {/* Physical left/top on purpose: pointer coordinates start at the left in
          Arabic too. */}
      <div
        ref={labelRef}
        className="absolute top-0 left-0 grid size-16 place-items-center rounded-full bg-gold-400 text-center text-xs leading-tight font-semibold tracking-wide text-ink-950 opacity-0 rtl:tracking-normal"
      >
        {text}
      </div>
    </div>
  );
}
