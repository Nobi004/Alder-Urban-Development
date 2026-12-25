"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap } from "@/lib/motion/gsap";
import { DURATION, EASE, MEDIA } from "@/lib/motion/tokens";
import { useScopedGsap } from "@/lib/motion/useScopedGsap";

interface SectorPreviewProps {
  /** One image URL per list item, in the same order. */
  images: readonly string[];
  className?: string;
}

/** Pixels kept between the frame and the viewport edge. */
const EDGE = 16;
/** Pixels between the list and the frame hanging below it. */
const GAP = 16;
/** Degrees. */
const MAX_LEAN = 4;
/** Degrees of lean per pixel the frame is behind the cursor. */
const LEAN = 0.03;

// Polygons, not `inset()`: browsers shorten `inset(0% 0% 0% 0%)` to
// `inset(0%)`, and GSAP cannot tween between different numbers of values.
const OPEN = "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)";
const SHUT_TOP = "polygon(0% 0%, 100% 0%, 100% 0%, 0% 0%)";
const SHUT_LEFT = "polygon(0% 0%, 0% 0%, 0% 100%, 0% 100%)";
const SHUT_RIGHT = "polygon(100% 0%, 100% 0%, 100% 100%, 100% 100%)";

/**
 * A small picture of the hovered or focused sector that trails the cursor.
 * It hangs below the list and follows sideways only, so it never covers text.
 *
 * Render it as a direct child of a positioned wrapper around the list; items
 * are the wrapper's `[data-intro-item]` elements, matched by index. It is
 * server-rendered invisible and only wakes up under `MEDIA.desktop`.
 */
export function SectorPreview({ images, className = "" }: SectorPreviewProps) {
  const moverRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  useScopedGsap(
    () => {
      const mover = moverRef.current;
      const frame = frameRef.current;
      const wrapper = mover?.parentElement;
      if (!mover || !frame || !wrapper) return;

      gsap.matchMedia().add(MEDIA.desktop, () => {
        const items = Array.from(
          wrapper.querySelectorAll<HTMLElement>("[data-intro-item]"),
        );
        const pictures = Array.from(frame.children) as HTMLElement[];

        let targetX = 0;
        // Created here, not in the handlers, so the context reverts them.
        const leanTo = gsap.quickTo(frame, "rotation", {
          duration: DURATION.base,
          ease: EASE.out,
        });
        const follow = { duration: DURATION.reveal, ease: EASE.out };
        const xTo = gsap.quickTo(mover, "x", {
          ...follow,
          // The distance still to cover stands in for speed. It falls to zero
          // by itself, so the frame straightens when the mouse stops.
          onUpdate: () => {
            const behind = targetX - Number(gsap.getProperty(mover, "x"));
            leanTo(gsap.utils.clamp(-MAX_LEAN, MAX_LEAN, behind * LEAN));
          },
        });

        let mode: "pointer" | "focus" | null = null;
        let rect = wrapper.getBoundingClientRect();
        let clientX = 0;
        let clientY = 0;
        /** Picture on show, and the one it is wiping over. */
        let shown = -1;
        let under = -1;
        let layer = 0;
        let reveal: gsap.core.Tween | undefined;
        let wipe: gsap.core.Tween | undefined;

        const isHidden = () => Number(gsap.getProperty(frame, "opacity")) === 0;

        const indexOf = (target: EventTarget | null) =>
          target instanceof Element
            ? items.findIndex((item) => item.contains(target))
            : -1;

        /** Centre the frame below the list, under a point on the screen. */
        const place = (centreX: number, jump: boolean) => {
          const width = mover.offsetWidth;
          const viewport = document.documentElement.clientWidth;
          // Clamped, or a frame near the edge would make the page scroll
          // sideways.
          const left = gsap.utils.clamp(
            EDGE,
            Math.max(EDGE, viewport - EDGE - width),
            centreX - width / 2,
          );
          targetX = left - rect.left;
          gsap.set(mover, { y: rect.height + GAP });
          if (jump) {
            xTo(targetX, targetX);
            leanTo(0, 0);
          } else {
            xTo(targetX);
          }
        };

        const placeAtItem = (index: number, jump: boolean) => {
          const box = items[index].getBoundingClientRect();
          place(box.left + box.width / 2, jump);
        };

        const showPicture = (index: number, instant: boolean) => {
          if (index === shown) return;
          const picture = pictures[index];

          if (!instant && index === under && wipe?.isActive()) {
            // Turned back half way: run the same wipe the other way.
            wipe.reversed(!wipe.reversed());
          } else {
            gsap.killTweensOf(picture);
            picture.style.zIndex = String(++layer);
            if (instant) {
              gsap.set(picture, { clipPath: OPEN });
            } else {
              // Compared on screen, so the direction is right in Arabic too.
              const toRight =
                items[index].getBoundingClientRect().left >
                items[shown].getBoundingClientRect().left;
              wipe = gsap.fromTo(
                picture,
                { clipPath: toRight ? SHUT_LEFT : SHUT_RIGHT },
                { clipPath: OPEN, duration: DURATION.slow, ease: EASE.out },
              );
            }
          }
          under = shown;
          shown = index;
        };

        const open = (index: number, next: "pointer" | "focus") => {
          const hidden = isHidden();
          showPicture(index, hidden);
          if (mode === null) {
            reveal?.kill();
            if (hidden) gsap.set(frame, { clipPath: SHUT_TOP });
            reveal = gsap.to(frame, {
              clipPath: OPEN,
              opacity: 1,
              duration: DURATION.slow,
              ease: EASE.out,
            });
          }
          mode = next;
        };

        const close = () => {
          if (mode === null) return;
          mode = null;
          reveal?.kill();
          reveal = gsap.to(frame, {
            clipPath: SHUT_TOP,
            opacity: 0,
            duration: DURATION.slow,
            ease: EASE.out,
          });
        };

        // Also bound to `pointerover`, which browsers send when the list
        // scrolls under a still cursor.
        const onPointer = (event: PointerEvent) => {
          if (event.pointerType !== "mouse") return;
          // Tabbing can scroll the list under a resting mouse. Only a real
          // movement takes the frame back from the keyboard.
          if (
            mode === "focus" &&
            (event.type === "pointerover" ||
              (event.movementX === 0 && event.movementY === 0))
          ) {
            return;
          }
          clientX = event.clientX;
          clientY = event.clientY;

          const index = indexOf(event.target);
          if (index >= 0 && !pictures[index]) {
            close();
            return;
          }
          // Between two items: keep the current picture.
          if (index < 0 && mode === null) return;

          // `scroll` and `resize` keep this fresh while the mouse is inside.
          if (mode !== "pointer") rect = wrapper.getBoundingClientRect();
          // Fully faded out: start at the cursor instead of sweeping in from
          // wherever the frame was last seen.
          place(clientX, isHidden() && mode === null);
          if (index >= 0) open(index, "pointer");
        };

        const onLeave = (event: PointerEvent) => {
          if (event.pointerType === "mouse" && mode === "pointer") close();
        };

        const onFocusIn = (event: FocusEvent) => {
          const index = indexOf(event.target);
          if (index < 0 || !pictures[index]) return;
          // A mouse click also focuses the link; that is not keyboard use.
          if (!(event.target as Element).matches(":focus-visible")) return;
          rect = wrapper.getBoundingClientRect();
          placeAtItem(index, isHidden());
          open(index, "focus");
        };

        const onFocusOut = (event: FocusEvent) => {
          if (mode === "focus" && indexOf(event.relatedTarget) < 0) close();
        };

        const onKeyDown = (event: KeyboardEvent) => {
          if (event.key === "Escape") close();
        };

        // The list moves under a still cursor, with no pointermove to say so.
        // A focused item needs nothing: the frame scrolls along with it.
        const onScroll = () => {
          if (mode !== "pointer") return;
          rect = wrapper.getBoundingClientRect();
          const hit = document.elementFromPoint(clientX, clientY);
          if (!hit || !wrapper.contains(hit)) {
            close();
            return;
          }
          const index = indexOf(hit);
          if (index >= 0 && pictures[index]) open(index, "pointer");
        };

        const onResize = () => {
          rect = wrapper.getBoundingClientRect();
          if (mode === "pointer") {
            place(clientX, true);
          } else if (mode === "focus") {
            placeAtItem(shown, true);
          } else {
            // Even invisible, a frame left past the new edge would make the
            // page scroll sideways.
            place(rect.left, true);
          }
        };

        wrapper.addEventListener("pointermove", onPointer);
        wrapper.addEventListener("pointerover", onPointer);
        wrapper.addEventListener("pointerleave", onLeave);
        wrapper.addEventListener("focusin", onFocusIn);
        wrapper.addEventListener("focusout", onFocusOut);
        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onResize);

        return () => {
          wrapper.removeEventListener("pointermove", onPointer);
          wrapper.removeEventListener("pointerover", onPointer);
          wrapper.removeEventListener("pointerleave", onLeave);
          wrapper.removeEventListener("focusin", onFocusIn);
          wrapper.removeEventListener("focusout", onFocusOut);
          window.removeEventListener("keydown", onKeyDown);
          window.removeEventListener("scroll", onScroll);
          window.removeEventListener("resize", onResize);
          // Made in handlers, so the context does not know about these.
          reveal?.kill();
          gsap.killTweensOf(pictures);
          gsap.set(frame, { clearProps: "clipPath,opacity" });
          gsap.set(pictures, { clearProps: "clipPath,zIndex" });
        };
      });
    },
    { scope: moverRef },
  );

  return (
    // Physical left/top on purpose: pointer coordinates start at the left in
    // Arabic too. `display: none` plus lazy images means phones, touch screens
    // and reduced motion never download the pictures.
    <div
      ref={moverRef}
      aria-hidden="true"
      className={`pointer-events-none absolute top-0 left-0 z-20 hidden aspect-[4/3] w-72 will-change-transform motion-safe:lg:pointer-fine:block ${className}`}
    >
      {/* Not clipped at rest: a clipped image may never count as near the
          viewport, and so would not load until the first hover. */}
      <div
        ref={frameRef}
        className="relative isolate size-full overflow-hidden bg-ink-900 opacity-0"
      >
        {images.map((src, index) => (
          <div key={index} className="absolute inset-0">
            <Image
              src={src}
              alt=""
              fill
              sizes="18rem"
              loading="lazy"
              className="object-cover"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
