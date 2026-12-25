import * as THREE from "three";
import { HERO_REST, HERO_START } from "./cargo";
import type { Vec3 } from "./kit";

/**
 * The film's single, unbroken camera move. Between two keys the camera follows
 * a smooth curve, so there is never a cut or a corner.
 */
interface Key {
  /** Reel time. */
  at: number;
  camera: Vec3;
  look: Vec3;
  /** Degrees. Small numbers are long lenses. */
  lens: number;
  /** True when `camera` and `look` are measured from the hero crate. */
  follow?: boolean;
}

const KEYS: readonly Key[] = [
  // Oranges on the branch, low sun behind them.
  { at: -0.62, camera: [-90.6, 2.3, 2.7], look: [-92.2, 2.25, -0.3], lens: 27 },
  // Down with the falling fruit, into the crate.
  { at: -0.54, camera: [-90.1, 1.75, 3.7], look: [-92, 1.15, 0.4], lens: 32 },
  { at: -0.45, camera: [-93.9, 1.35, 3.6], look: [-91.5, 0.75, 0.1], lens: 36 },
  // Behind the crate, along the rows and through the curtain.
  { at: -0.36, camera: [-3.7, 0.7, 1.5], look: [2.6, 0.25, -1.1], lens: 40, follow: true },
  { at: -0.27, camera: [-3.4, 0.5, 1.1], look: [2.6, 0.15, -0.8], lens: 40, follow: true },
  // Past it in the cold, then looking back.
  { at: -0.19, camera: [0.7, 0.45, 2.7], look: [-0.2, 0.05, -0.5], lens: 40, follow: true },
  { at: -0.11, camera: [2.9, 0.4, 1.7], look: [-2, 0.1, -0.35], lens: 40, follow: true },
  { at: -0.04, camera: [0.1, 0.8, 2.1], look: [-0.05, 0.1, 0], lens: 30, follow: true },
  // Oranges, close enough to see the skin.
  { at: 0, camera: [-10.55, 1.78, 2.35], look: [-9.35, 1.16, 0.88], lens: 25 },
  { at: 0.07, camera: [-11.4, 1.9, 3.1], look: [-9.2, 1.2, 0.5], lens: 29 },
  // Back and round, to watch the crates fly in.
  { at: 0.18, camera: [-14.6, 2.5, 3.6], look: [-7.2, 1.9, -0.7], lens: 36 },
  { at: 0.3, camera: [-13.4, 2.1, 1.1], look: [-5.6, 2.2, -0.2], lens: 34 },
  // The doors close, and the camera slides along the side.
  { at: 0.43, camera: [-11.6, 1.7, 5.6], look: [-4.2, 2.1, 0.2], lens: 36 },
  { at: 0.54, camera: [-3.4, 1.25, 10.4], look: [-0.7, 2.0, 0], lens: 38 },
  { at: 0.66, camera: [6.6, 0.85, 8.6], look: [1.9, 1.85, 0], lens: 38 },
  // Low in front, into the headlights.
  { at: 0.77, camera: [13.2, 1.0, 3.9], look: [3.2, 1.75, 0], lens: 34 },
  // Up and behind: the road, the city and the light at the end.
  { at: 0.88, camera: [4.5, 4.4, 12.6], look: [1.5, 1.9, 0], lens: 40 },
  { at: 1, camera: [-18, 5.4, 2.6], look: [14, 1.9, -0.9], lens: 38 },
  // Off the road, round the front and in under the canopy.
  { at: 1.08, camera: [-14, 3.2, -7.5], look: [4, 2, 0], lens: 40 },
  { at: 1.15, camera: [2.5, 1.5, -8.6], look: [1.5, 2.1, 0], lens: 44 },
  { at: 1.21, camera: [6.4, 1.25, -5.2], look: [2.2, 1.15, -1.2], lens: 36 },
  // Away again, wide and high.
  { at: 1.31, camera: [-3, 3.6, -13], look: [3, 2.2, 0], lens: 44 },
  { at: 1.4, camera: [-16, 3.4, -11.5], look: [0, 4.2, 4], lens: 48 },
  // The last crate comes out, in front of the lit hotel.
  { at: 1.5, camera: [-16, 1.9, -6.6], look: [-6.4, 3.3, 2], lens: 46 },
  { at: 1.62, camera: [-14.3, 1.55, -5.1], look: [-6.7, 2.95, 2.4], lens: 47 },
];

/** Before this the camera travels with the hero crate, after it on its own. */
const HANDOVER = 0;

/**
 * Keys are stored relative to the crate (or to where it rests, once handed
 * over). While the crate stands still that is the same as a fixed place, so the
 * camera can pick it up and let it go without a jump.
 */
function relative(key: Key, point: Vec3, axis: 0 | 1 | 2): number {
  if (key.follow) return point[axis];
  return point[axis] - (key.at < HANDOVER ? HERO_START : HERO_REST)[axis];
}

/** Portrait screens see at least this much width, as a share of the height. */
const MIN_ASPECT = 1.15;

/**
 * Smooth curve through values that are not evenly spaced in time: the speed on
 * both sides of a key is the same, so the camera never jerks.
 */
function track(values: readonly number[]) {
  const slopes = values.map((_, index) => {
    const before = Math.max(0, index - 1);
    const after = Math.min(KEYS.length - 1, index + 1);
    return (values[after] - values[before]) / (KEYS[after].at - KEYS[before].at);
  });
  slopes[0] = slopes[slopes.length - 1] = 0;
  return (index: number, t: number): number => {
    const span = KEYS[index + 1].at - KEYS[index].at;
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * values[index] +
      (t3 - 2 * t2 + t) * span * slopes[index] +
      (3 * t2 - 2 * t3) * values[index + 1] +
      (t3 - t2) * span * slopes[index + 1]
    );
  };
}

export function createShots() {
  const axes = [0, 1, 2] as const;
  const camera = axes.map((axis) => track(KEYS.map((key) => relative(key, key.camera, axis))));
  const look = axes.map((axis) => track(KEYS.map((key) => relative(key, key.look, axis))));
  const target = new THREE.Vector3();
  const rest = new THREE.Vector3(...HERO_REST);

  return function frame(
    lens: THREE.PerspectiveCamera,
    reel: number,
    seconds: number,
    hero: THREE.Vector3,
  ): void {
    let index = 0;
    while (index < KEYS.length - 2 && reel > KEYS[index + 1].at) index++;
    const from = KEYS[index];
    const to = KEYS[index + 1];
    const t = THREE.MathUtils.clamp((reel - from.at) / (to.at - from.at), 0, 1);
    const soft = t * t * (3 - 2 * t);
    const origin = reel < HANDOVER ? hero : rest;

    lens.position.set(camera[0](index, t), camera[1](index, t), camera[2](index, t));
    lens.position.add(origin);
    target.set(look[0](index, t), look[1](index, t), look[2](index, t));
    target.add(origin);
    // A hand-held breath, a few millimetres.
    lens.position.y += Math.sin(seconds * 0.7) * 0.012;
    lens.position.z += Math.sin(seconds * 0.5 + 1) * 0.014;
    lens.lookAt(target);

    const degrees = THREE.MathUtils.lerp(from.lens, to.lens, soft);
    const widen = Math.min(1.75, Math.max(1, MIN_ASPECT / lens.aspect));
    lens.fov =
      THREE.MathUtils.RAD2DEG *
      2 *
      Math.atan(Math.tan((degrees * THREE.MathUtils.DEG2RAD) / 2) * widen);
    lens.updateProjectionMatrix();
  };
}
