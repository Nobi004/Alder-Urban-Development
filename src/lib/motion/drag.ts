"use client";

import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { gsap } from "./gsap";

/**
 * Drag with inertia. Load it with a dynamic `import()` when a draggable element
 * comes near the screen, so the first page load does not pay for it.
 */
gsap.registerPlugin(Draggable, InertiaPlugin);

export { Draggable };
