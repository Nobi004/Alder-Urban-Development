import * as THREE from "three";
import { box, merge, paint, seeded, type Vec3 } from "./kit";
import { ease, HERO } from "../timeline";
import { HERO_TREE } from "./grove";
import { TROLLEY } from "./hotel";
import { CARGO } from "./truck";

/** Outside of one crate: x is its depth in the truck, z its width. */
const CRATE = { x: 0.86, y: 0.54, z: 1.08 } as const;
const PER_CRATE = 30;

/** Reel time in which the crates fly, and how long one flight takes. */
const FIRST = 0.07;
const LAST = 0.36;
const FLIGHT = 0.085;

export interface Cargo {
  root: THREE.Group;
  /** Middle of the hero crate, which the camera follows. */
  hero: THREE.Vector3;
  update(reel: number): void;
  /** Standing crates for a set, less detailed and drawn in a few calls. */
  stock(spots: readonly StockSpot[]): THREE.Group;
}

export interface StockSpot {
  at: Vec3;
  /** Which produce, 0 to 5. */
  kind: number;
  turn: number;
}

interface Produce {
  geometry: THREE.BufferGeometry;
  roughness: number;
  bump: number;
}

/** Colours a geometry by painting its vertices, so parts can be merged. */
function tint(geometry: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  const color = new THREE.Color(hex);
  const count = geometry.getAttribute("position").count;
  const values = new Float32Array(count * 3);
  for (let index = 0; index < count; index++) color.toArray(values, index * 3);
  geometry.setAttribute("color", new THREE.BufferAttribute(values, 3));
  return geometry;
}

/** A sphere pushed in or out per point. `shape` gets the height, -1 to 1. */
function fruit(
  detail: number,
  radius: number,
  hex: number,
  shape: (height: number, angle: number) => Vec3,
  /** Radius at the bottom and top, and height. */
  stem?: { hex: number; size: Vec3; y: number },
): THREE.BufferGeometry {
  const geometry = new THREE.SphereGeometry(radius, detail, Math.round(detail * 0.7));
  const position = geometry.getAttribute("position");
  for (let index = 0; index < position.count; index++) {
    const [x, y, z] = [position.getX(index), position.getY(index), position.getZ(index)];
    const [sx, sy, sz] = shape(y / radius, Math.atan2(z, x));
    position.setXYZ(index, x * sx, y * sy, z * sz);
  }
  geometry.computeVertexNormals();
  const parts = [tint(geometry, hex)];
  if (stem)
    parts.push(
      tint(
        new THREE.CylinderGeometry(stem.size[1], stem.size[0], stem.size[2], 7).translate(
          0,
          stem.y,
          0,
        ),
        stem.hex,
      ),
    );
  return merge(parts);
}

function produceKinds(detail: number): Produce[] {
  const round = (): Vec3 => [1, 1, 1];
  const dimple = (y: number): Vec3 => {
    const dip = 1 - 0.32 * Math.max(0, Math.abs(y) - 0.72) ** 1.2 * 2.2;
    return [1 - 0.07 * Math.max(0, -y), dip * 0.96, 1 - 0.07 * Math.max(0, -y)];
  };
  return [
    {
      geometry: fruit(detail, 0.104, 0xf06a08, round, {
        hex: 0x4d6b26,
        size: [0.011, 0.005, 0.008],
        y: 0.104,
      }),
      roughness: 0.46,
      bump: 0.9,
    },
    {
      geometry: fruit(detail, 0.1, 0xb81a18, dimple, {
        hex: 0x4a3016,
        size: [0.004, 0.006, 0.05],
        y: 0.1,
      }),
      roughness: 0.28,
      bump: 0,
    },
    {
      geometry: fruit(detail, 0.094, 0xf2c21c, (y) => {
        const point = 1 + 0.42 * Math.abs(y) ** 5;
        return [0.92, point, 0.92];
      }),
      roughness: 0.42,
      bump: 0.7,
    },
    {
      // Lettuce: a ball with ruffled leaves.
      geometry: fruit(detail * 2, 0.118, 0x6fa22f, (y, angle) => {
        const ruffle =
          1 +
          0.11 * Math.sin(angle * 9 + y * 6) * (1 - Math.abs(y)) +
          0.06 * Math.sin(angle * 23 - y * 11);
        return [ruffle, 0.82 + 0.05 * Math.sin(angle * 13), ruffle];
      }),
      roughness: 0.62,
      bump: 0,
    },
    {
      geometry: fruit(detail, 0.1, 0x7fae2a, dimple, {
        hex: 0x4a3016,
        size: [0.004, 0.006, 0.045],
        y: 0.1,
      }),
      roughness: 0.3,
      bump: 0,
    },
    {
      geometry: fruit(
        detail,
        0.098,
        0xd3260f,
        (y, angle) => {
          const rib = 1 + 0.035 * Math.cos(angle * 5) * (1 - Math.abs(y));
          return [rib, 0.8, rib];
        },
        { hex: 0x3f6a20, size: [0.028, 0.006, 0.014], y: 0.076 },
      ),
      roughness: 0.18,
      bump: 0,
    },
  ];
}

function crateGeometry(): THREE.BufferGeometry {
  const { x, y, z } = CRATE;
  const parts: THREE.BufferGeometry[] = [];
  const board = 0.022;
  for (let slat = 0; slat < 3; slat++) {
    const height = -y / 2 + 0.1 + slat * 0.165;
    for (const side of [1, -1]) {
      parts.push(
        box([x, 0.125, board], [0, height, side * (z / 2 - board / 2)], 0.006),
        box([board, 0.125, z - board * 2], [side * (x / 2 - board / 2), height, 0], 0.006),
      );
    }
  }
  for (let slat = 0; slat < 5; slat++) {
    parts.push(box([x - 0.05, 0.02, 0.18], [0, -y / 2 + 0.02, (slat - 2) * 0.205]));
  }
  for (const sx of [1, -1]) {
    for (const sz of [1, -1]) {
      parts.push(
        box([0.05, y - 0.03, 0.05], [sx * (x / 2 - 0.047), 0, sz * (z / 2 - 0.047)], 0.006),
      );
    }
  }
  // Fills the crate under the visible layer, so no light shows through.
  parts.push(box([x - 0.12, 0.2, z - 0.12], [0, -y / 2 + 0.13, 0]));
  return merge(parts);
}

function woodTexture() {
  const random = seeded(11);
  return paint(256, 256, (context) => {
    context.fillStyle = "#b98d58";
    context.fillRect(0, 0, 256, 256);
    for (let line = 0; line < 150; line++) {
      const y = random() * 256;
      const shade = random();
      context.strokeStyle = `rgba(${shade > 0.6 ? "240,205,150" : "84,52,24"},${0.06 + random() * 0.2})`;
      context.lineWidth = 0.5 + random() * 2;
      context.beginPath();
      context.moveTo(0, y);
      context.bezierCurveTo(80, y + random() * 8 - 4, 170, y + random() * 8 - 4, 256, y);
      context.stroke();
    }
  });
}

/** Tiny pores, for citrus skin. */
function peelTexture() {
  const random = seeded(5);
  return paint(
    256,
    256,
    (context) => {
      context.fillStyle = "#808080";
      context.fillRect(0, 0, 256, 256);
      for (let pore = 0; pore < 2600; pore++) {
        context.fillStyle = `rgba(20,20,20,${0.2 + random() * 0.4})`;
        context.beginPath();
        context.arc(random() * 256, random() * 256, 0.8 + random() * 1.1, 0, 7);
        context.fill();
      }
    },
    { color: false, repeat: [2, 1] },
  );
}

/** On the short stack of pallets beside the truck. */
export const HERO_REST: Vec3 = [-9.3, 0.7 + CRATE.y / 2, 0.9];
/** On the ground under the tree. */
export const HERO_START: Vec3 = [-91.9, 0.06 + CRATE.y / 2, 0.75];

/** From under the tree, through the cold store, to the dock. */
const CARRY = new THREE.CatmullRomCurve3(
  [
    HERO_START,
    [-89.8, 1.1, 0.85],
    [-84, 1.42, 0.9],
    [-58, 1.38, 0.9],
    [-44, 1.36, 0.9],
    [-29, 1.4, 0.9],
    [-14, 1.6, 0.9],
    [-9.9, 1.35, 0.9],
    HERO_REST,
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  false,
  "centripetal",
);

interface Flight {
  path: THREE.CatmullRomCurve3;
  start: number;
  yaw: number;
  tilt: number;
}

/** Where each crate waits, where it ends, and when it leaves. */
function planFlights(): Flight[] {
  const random = seeded(23);
  const slots: Vec3[] = [];
  for (const column of [2, 1, 0]) {
    for (let row = 0; row < 4; row++) {
      for (const side of [-1, 1]) {
        slots.push([
          CARGO.rear + 0.62 + column * 0.9,
          CARGO.floor + CRATE.y / 2 + row * (CRATE.y + 0.012),
          side * 0.565,
        ]);
      }
    }
  }

  // Two pallets on the far side of the dock, emptied from the top.
  const waiting: Vec3[] = [];
  for (let row = 3; row >= 0; row--) {
    for (const x of [-8.4, -9.4, -10.4]) {
      for (const z of [-2.5, -3.68]) {
        waiting.push([x, 0.16 + CRATE.y / 2 + row * (CRATE.y + 0.01), z]);
      }
    }
  }
  // The crate the film opens on leaves last.
  waiting[slots.length - 1] = HERO_REST;

  return slots.map((slot, index) => {
    const from = waiting[index];
    const lift = 3.2 + random() * 0.9;
    return {
      path: new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(...from),
          new THREE.Vector3(from[0] + 0.1, lift, from[2] * 0.72),
          new THREE.Vector3(-7, slot[1] + 0.32, slot[2] * 0.95),
          new THREE.Vector3(-5.6, slot[1] + 0.05, slot[2]),
          new THREE.Vector3(...slot),
        ],
        false,
        "centripetal",
      ),
      start: FIRST + ((LAST - FIRST) * index) / (slots.length - 1),
      yaw: (random() - 0.5) * 1.5,
      tilt: (random() - 0.5) * 0.5,
    };
  });
}

export function createCargo(detail: number): Cargo {
  const root = new THREE.Group();
  const flights = planFlights();
  const kinds = produceKinds(detail);
  const random = seeded(77);

  const crates = new THREE.InstancedMesh(
    crateGeometry(),
    new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.72 }),
    flights.length,
  );
  crates.castShadow = crates.receiveShadow = true;
  // The bounds of an instanced mesh are measured once, but these travel.
  crates.frustumCulled = false;
  root.add(crates);

  const peel = peelTexture();
  // The opening crate holds oranges.
  const kindOf = flights.map((_, index) =>
    index === flights.length - 1 ? 0 : (index * 5 + (index >> 2)) % kinds.length,
  );
  const seats = Array.from({ length: PER_CRATE }, (_, index) => {
    const lower = index < 20;
    const local = lower ? index : index - 20;
    const columns = lower ? 4 : 2;
    const rows = 5;
    const x = ((local % columns) - (columns - 1) / 2) * (lower ? 0.193 : 0.24);
    const z = (Math.floor(local / columns) - (rows - 1) / 2) * 0.196;
    const position = new THREE.Vector3(
      x + (random() - 0.5) * 0.03,
      (lower ? 0.1 : 0.245) + (random() - 0.5) * 0.03,
      z + (random() - 0.5) * 0.03 + (lower ? 0 : 0.02),
    );
    const rotation = new THREE.Quaternion().setFromEuler(
      new THREE.Euler((random() - 0.5) * 1.4, random() * 6.3, (random() - 0.5) * 1.4),
    );
    const scale = new THREE.Vector3().setScalar(0.93 + random() * 0.12);
    return new THREE.Matrix4().compose(position, rotation, scale);
  });

  const piles = kinds.map((kind, kindIndex) => {
    const owners = flights.map((_, index) => index).filter((index) => kindOf[index] === kindIndex);
    const mesh = new THREE.InstancedMesh(
      kind.geometry,
      new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: kind.roughness,
        clearcoat: 0.35,
        clearcoatRoughness: 0.35,
        ...(kind.bump > 0 ? { bumpMap: peel, bumpScale: kind.bump } : {}),
      }),
      owners.length * PER_CRATE,
    );
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    const shade = new THREE.Color();
    for (let index = 0; index < mesh.count; index++) {
      const light = 0.82 + random() * 0.26;
      mesh.setColorAt(index, shade.setRGB(light, light * (0.92 + random() * 0.12), light * 0.95));
    }
    root.add(mesh);
    return { mesh, owners };
  });

  // Where each orange hangs before it falls into the crate, lowest seats first.
  const hanging = seats.map(() => {
    const angle = 0.55 + random() * 2;
    return new THREE.Vector3(
      HERO_TREE[0] + Math.cos(angle) * 1.5,
      1.75 + random() * 1.25,
      HERO_TREE[2] + Math.sin(angle) * 1.85,
    );
  });
  const heroIndex = flights.length - 1;
  const hero = new THREE.Vector3();
  const last = flights[heroIndex].path.getPoint(1);
  const delivery = new THREE.CatmullRomCurve3(
    [
      last,
      new THREE.Vector3(-5.5, last.y + 0.12, last.z),
      new THREE.Vector3(-7.4, last.y + 0.2, last.z * 0.4 + TROLLEY[2] * 0.6),
      new THREE.Vector3(TROLLEY[0] + 0.3, TROLLEY[1] + 1.05, TROLLEY[2]),
      new THREE.Vector3(TROLLEY[0], TROLLEY[1] + CRATE.y / 2, TROLLEY[2]),
    ],
    false,
    "centripetal",
  );

  const stockGeometry = produceKinds(10).map((kind) => kind.geometry);

  const fruitPosition = new THREE.Vector3();
  const fruitRotation = new THREE.Quaternion();
  const fruitScale = new THREE.Vector3();
  /** One orange on its way from the branch to its seat in the crate. */
  const dropInto = (seat: THREE.Matrix4, index: number, reel: number, into: THREE.Matrix4) => {
    const { from, to } = HERO.fill;
    const fall = 0.034;
    const start = from + ((to - from - fall) * index) / (PER_CRATE - 1);
    const t = THREE.MathUtils.clamp((reel - start) / fall, 0, 1);
    into.multiplyMatrices(matrices[heroIndex], seat);
    if (t === 1) return;
    into.decompose(fruitPosition, fruitRotation, fruitScale);
    const { x, y, z } = hanging[index];
    fruitPosition.set(
      THREE.MathUtils.lerp(x, fruitPosition.x, t),
      THREE.MathUtils.lerp(y, fruitPosition.y, t * t),
      THREE.MathUtils.lerp(z, fruitPosition.z, t),
    );
    into.compose(fruitPosition, fruitRotation, fruitScale);
  };

  const position = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const unit = new THREE.Vector3(1, 1, 1);
  const crateMatrix = new THREE.Matrix4();
  const matrix = new THREE.Matrix4();
  const matrices = flights.map(() => new THREE.Matrix4());
  let drawnAt = Number.NaN;

  return {
    root,
    hero,

    stock(spots) {
      const group = new THREE.Group();
      const standing = new THREE.InstancedMesh(crates.geometry, crates.material, spots.length);
      const crateAt = spots.map(({ at, turn }) =>
        new THREE.Matrix4().makeRotationY(turn).setPosition(...at),
      );
      crateAt.forEach((place, index) => standing.setMatrixAt(index, place));
      standing.receiveShadow = true;
      group.add(standing);
      // Only the fruit that shows above the rim.
      const visible = seats.slice(10);
      stockGeometry.forEach((geometry, kind) => {
        const owners = crateAt.filter((_, index) => spots[index].kind === kind);
        const mesh = new THREE.InstancedMesh(
          geometry,
          piles[kind].mesh.material,
          owners.length * visible.length,
        );
        owners.forEach((place, order) =>
          visible.forEach((seat, index) =>
            mesh.setMatrixAt(order * visible.length + index, matrix.multiplyMatrices(place, seat)),
          ),
        );
        mesh.receiveShadow = true;
        group.add(mesh);
      });
      return group;
    },

    update(reel) {
      // After loading nothing moves inside the truck, so nothing is uploaded.
      const settled = LAST + FLIGHT;
      const at = reel < HERO.deliver.from ? Math.min(reel, settled) : reel;
      if (at === drawnAt) return;
      drawnAt = at;

      flights.forEach(({ path, start, yaw, tilt }, index) => {
        const raw = THREE.MathUtils.clamp((at - start) / FLIGHT, 0, 1);
        const eased = raw * raw * (3 - 2 * raw);
        path.getPoint(eased, position);
        const swing = Math.sin(Math.PI * eased);
        rotation.setFromEuler(euler.set(tilt * swing, yaw * swing, tilt * 0.7 * swing));
        if (index === heroIndex) {
          const carried = ease(at, HERO.carry.from, HERO.carry.to);
          const delivered = ease(at, HERO.deliver.from, HERO.deliver.to);
          if (at < 0) {
            CARRY.getPointAt(carried, position);
            const sway = Math.sin(Math.PI * carried);
            rotation.setFromEuler(
              euler.set(
                Math.sin(at * 60) * 0.05 * sway,
                Math.sin(at * 34) * 0.12 * sway,
                -0.05 * sway,
              ),
            );
          } else if (delivered > 0) {
            delivery.getPoint(delivered, position);
            rotation.setFromEuler(euler.set(0, Math.sin(Math.PI * delivered) * 0.5, 0));
          }
          hero.copy(position);
        }
        crateMatrix.compose(position, rotation, unit);
        matrices[index].copy(crateMatrix);
        crates.setMatrixAt(index, crateMatrix);
      });
      crates.instanceMatrix.needsUpdate = true;

      for (const { mesh, owners } of piles) {
        owners.forEach((owner, order) => {
          seats.forEach((seat, index) => {
            if (owner === heroIndex && at < HERO.fill.to) dropInto(seat, index, at, matrix);
            else matrix.multiplyMatrices(matrices[owner], seat);
            mesh.setMatrixAt(order * PER_CRATE + index, matrix);
          });
        });
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
