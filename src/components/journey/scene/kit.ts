import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

/** Small helpers shared by the models of the 3D journey. Units are metres. */

export type Vec3 = [x: number, y: number, z: number];

/** Repeatable random numbers, so the film looks the same on every visit. */
export function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

/** 0 before `from`, 1 after `to`, eased in between. */
export function ramp(value: number, from: number, to: number): number {
  return THREE.MathUtils.smoothstep(value, from, to);
}

/** A box, optionally rounded, moved into place. */
export function box(size: Vec3, at: Vec3, radius = 0): THREE.BufferGeometry {
  const geometry =
    radius > 0 ? new RoundedBoxGeometry(...size, 3, radius) : new THREE.BoxGeometry(...size);
  // Rounded boxes have no index; dropping it everywhere lets all parts merge.
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  return flat.translate(...at);
}

/** One geometry from many: one draw call instead of dozens. */
export function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const flat = parts.map((part) => (part.index ? part.toNonIndexed() : part));
  const merged = mergeGeometries(flat);
  if (!merged) throw new Error("Journey: geometries could not be merged");
  parts.forEach((part) => part.dispose());
  return merged;
}

export function solid(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  { cast = true, receive = true } = {},
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

/** A texture painted on a 2D canvas, so no image files have to load. */
export function paint(
  width: number,
  height: number,
  draw: (context: CanvasRenderingContext2D) => void,
  { color = true, repeat }: { color?: boolean; repeat?: [number, number] } = {},
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context) draw(context);
  const texture = new THREE.CanvasTexture(canvas);
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(...repeat);
  }
  texture.anisotropy = 8;
  return texture;
}

/** Soft round light, for halos around lamps. */
export function glowTexture(): THREE.CanvasTexture {
  return paint(128, 128, (context) => {
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.18, "rgba(255,255,255,0.42)");
    gradient.addColorStop(0.5, "rgba(255,255,255,0.09)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
  });
}

export function halo(
  map: THREE.Texture,
  color: number,
  size: number,
  opacity = 1,
  /** False draws it over everything, so a nearby surface cannot cut it. */
  depthTest = true,
): THREE.Sprite {
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map,
      color,
      opacity,
      transparent: true,
      depthWrite: false,
      depthTest,
      blending: THREE.AdditiveBlending,
      fog: false,
    }),
  );
  sprite.scale.setScalar(size);
  return sprite;
}

/** Frees the graphics memory of everything below `root`. */
export function disposeTree(root: THREE.Object3D): void {
  root.traverse((object) => {
    const { geometry, material } = object as Partial<THREE.Mesh>;
    geometry?.dispose();
    if (object instanceof THREE.InstancedMesh) object.dispose();
    for (const entry of material ? [material].flat() : []) {
      for (const value of Object.values(entry)) {
        if (value instanceof THREE.Texture) value.dispose();
      }
      entry.dispose();
    }
  });
}
