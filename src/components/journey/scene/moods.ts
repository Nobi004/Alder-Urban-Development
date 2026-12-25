import * as THREE from "three";
import type { Vec3 } from "./kit";

/** Light, haze and sky at one moment of the film, in reel time. */
interface Mood {
  at: number;
  /** 1 is the golden sky of the grove, 0 the night. */
  day: number;
  haze: number;
  /** Fog density. */
  thick: number;
  ambient: { sky: number; ground: number; power: number };
  /** Sun or moon. */
  sun: { color: number; power: number; from: Vec3 };
  key: { color: number; power: number; from: Vec3; to: Vec3 };
  rim: { color: number; power: number; from: Vec3; to: Vec3 };
  reflections: number;
  /** True when both lamps are placed relative to the hero crate. */
  follow?: boolean;
}

const NIGHT = {
  day: 0,
  haze: 0x0d0e12,
  thick: 0.0085,
  ambient: { sky: 0x3a4a66, ground: 0x17120c, power: 0.5 },
  sun: { color: 0x8fb0e8, power: 0.7, from: [8, 14, -18] as Vec3 },
  reflections: 0.75,
};

const GROVE = {
  day: 1,
  haze: 0xc08a55,
  thick: 0.011,
  ambient: { sky: 0xffd9ae, ground: 0x5c4a2c, power: 1.15 },
  sun: { color: 0xffb25e, power: 3.4, from: [18, 7, -9] as Vec3 },
  reflections: 0.8,
};

const COLD = {
  day: 0,
  haze: 0x12222e,
  thick: 0.02,
  ambient: { sky: 0x9ccfff, ground: 0x2a3f4d, power: 1.35 },
  sun: { color: 0x8fb0e8, power: 0, from: [8, 14, -18] as Vec3 },
  reflections: 0.7,
};

const DOCK = {
  ...NIGHT,
  key: {
    color: 0xffcf94,
    power: 150,
    from: [-10.5, 6.4, 5.4] as Vec3,
    to: [-7.6, 1, -0.6] as Vec3,
  },
  rim: { color: 0xa9c4ff, power: 60, from: [-16, 5.6, -5.5] as Vec3, to: [-8, 1.2, 0] as Vec3 },
};

const MOODS: readonly Mood[] = [
  {
    at: -0.62,
    ...GROVE,
    key: { color: 0xffe2b8, power: 95, from: [-88.5, 5.4, 7], to: [-92, 1.2, 0.4] },
    rim: { color: 0xffb060, power: 90, from: [-86, 5, -6], to: [-92, 1, 0.6] },
  },
  {
    at: -0.4,
    ...GROVE,
    follow: true,
    key: { color: 0xffe2b8, power: 85, from: [-1.5, 4.6, 5.2], to: [0, 0, 0] },
    rim: { color: 0xffb060, power: 90, from: [5, 4, -5], to: [0, 0, 0] },
  },
  {
    at: -0.265,
    ...GROVE,
    follow: true,
    key: { color: 0xffe2b8, power: 60, from: [-1, 3.4, 4], to: [0, 0, 0] },
    rim: { color: 0xffb060, power: 40, from: [4, 3, -3], to: [0, 0, 0] },
  },
  {
    at: -0.225,
    ...COLD,
    follow: true,
    key: { color: 0xeaf5ff, power: 62, from: [1.5, 3.1, 4], to: [0, 0, 0] },
    rim: { color: 0x7fc0ff, power: 60, from: [-4, 2.8, -2.4], to: [0, 0, 0] },
  },
  {
    at: -0.12,
    ...COLD,
    follow: true,
    key: { color: 0xeaf5ff, power: 62, from: [2.5, 3.1, 3.6], to: [0, 0, 0] },
    rim: { color: 0x7fc0ff, power: 60, from: [-4, 2.8, -2.4], to: [0, 0, 0] },
  },
  { at: -0.05, ...DOCK },
  { at: 0.55, ...DOCK },
  { at: 0.66, ...DOCK, key: { ...DOCK.key, power: 0 }, rim: { ...DOCK.rim, power: 0 } },
  {
    at: 1.04,
    ...NIGHT,
    key: { color: 0xfff0d6, power: 0, from: [3.5, 5.2, -5.5], to: [0.8, 1, 0] },
    rim: { color: 0xffe0b0, power: 0, from: [-6, 5.2, -4], to: [-2, 1.4, 0] },
  },
  {
    at: 1.15,
    ...NIGHT,
    ambient: { sky: 0x8a8f98, ground: 0x2a251d, power: 0.75 },
    key: { color: 0xfff0d6, power: 34, from: [3.5, 5.2, -5.5], to: [0.8, 1, 0] },
    rim: { color: 0xffe0b0, power: 22, from: [-6, 5.2, -4], to: [-2, 1.4, 0] },
  },
  {
    at: 1.26,
    ...NIGHT,
    ambient: { sky: 0x8a8f98, ground: 0x2a251d, power: 0.75 },
    key: { color: 0xfff0d6, power: 34, from: [3.5, 5.2, -5.5], to: [0.8, 1, 0] },
    rim: { color: 0xffe0b0, power: 22, from: [-6, 5.2, -4], to: [-2, 1.4, 0] },
  },
  {
    at: 1.33,
    ...NIGHT,
    key: { color: 0xffd6a0, power: 0, from: [-12, 6.5, -8], to: [-8, 1, 0] },
    rim: { color: 0xffbf78, power: 0, from: [-5, 6, 8], to: [-9, 1, 0] },
  },
  {
    at: 1.46,
    ...NIGHT,
    ambient: { sky: 0x6a6a74, ground: 0x33271a, power: 0.7 },
    key: { color: 0xffd6a0, power: 105, from: [-12, 6.5, -8], to: [-8, 1, 0] },
    rim: { color: 0xffbf78, power: 90, from: [-5, 6, 8], to: [-9, 1, 0] },
  },
];

export interface MoodLights {
  ambient: THREE.HemisphereLight;
  sun: THREE.DirectionalLight;
  key: THREE.SpotLight;
  rim: THREE.SpotLight;
}

export function createMoods(scene: THREE.Scene, lights: MoodLights) {
  const fog = scene.fog as THREE.FogExp2;
  const { lerp } = THREE.MathUtils;
  const color = new THREE.Color();
  const point = new THREE.Vector3();
  const blendColor = (target: THREE.Color, a: number, b: number, t: number) =>
    target.set(a).lerp(color.set(b), t);
  const blendPoint = (target: THREE.Vector3, a: Vec3, b: Vec3, t: number) =>
    target.set(...a).lerp(point.set(...b), t);

  /** Sets every light. Returns how much of the golden sky shows. */
  return function setMood(reel: number, hero: THREE.Vector3): number {
    let index = 0;
    while (index < MOODS.length - 2 && reel > MOODS[index + 1].at) index++;
    const a = MOODS[index];
    const b = MOODS[index + 1];
    const t = THREE.MathUtils.smoothstep(reel, a.at, b.at);

    blendColor(fog.color, a.haze, b.haze, t);
    fog.density = lerp(a.thick, b.thick, t);
    scene.environmentIntensity = lerp(a.reflections, b.reflections, t);

    blendColor(lights.ambient.color, a.ambient.sky, b.ambient.sky, t);
    blendColor(lights.ambient.groundColor, a.ambient.ground, b.ambient.ground, t);
    lights.ambient.intensity = lerp(a.ambient.power, b.ambient.power, t);

    blendColor(lights.sun.color, a.sun.color, b.sun.color, t);
    lights.sun.intensity = lerp(a.sun.power, b.sun.power, t);
    blendPoint(lights.sun.position, a.sun.from, b.sun.from, t);

    for (const name of ["key", "rim"] as const) {
      const light = lights[name];
      blendColor(light.color, a[name].color, b[name].color, t);
      light.intensity = lerp(a[name].power, b[name].power, t);
      blendPoint(light.position, a[name].from, b[name].from, t);
      blendPoint(light.target.position, a[name].to, b[name].to, t);
      const following = lerp(a.follow ? 1 : 0, b.follow ? 1 : 0, t);
      light.position.addScaledVector(hero, following);
      light.target.position.addScaledVector(hero, following);
    }
    return lerp(a.day, b.day, t);
  };
}
