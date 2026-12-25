import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { box, glowTexture, halo, merge, paint, ramp, solid, type Vec3 } from "./kit";

/** Inside of the cargo box, where the crates are stacked. */
export const CARGO = { floor: 1.22, rear: -5 } as const;

const WHEEL_RADIUS = 0.52;
const AXLES = [4.05, -2.5, -3.7];
/** Radians. The doors stand a little past straight back while loading. */
const DOOR_OPEN = 2.15;

export interface Truck {
  root: THREE.Group;
  /** `doors`: 1 is open. `lights`: 0 to 1. `distance`: metres driven. */
  update(state: { doors: number; lights: number; distance: number; camera: THREE.Vector3 }): void;
}

/** The cab seen from the side, x forward and y up. */
function cabProfile(): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(2.95, 0.78);
  shape.lineTo(5.05, 0.62);
  shape.quadraticCurveTo(5.3, 0.62, 5.32, 0.86);
  shape.lineTo(5.33, 1.62);
  shape.lineTo(5.02, 2.86);
  shape.quadraticCurveTo(4.93, 3.16, 4.6, 3.2);
  shape.lineTo(2.95, 3.24);
  shape.closePath();
  return shape;
}

function extrude(shape: THREE.Shape, depth: number, bevel: number) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: depth - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 5,
    curveSegments: 24,
  }).translate(0, 0, -depth / 2 + bevel);
  // Round where the shape is round, sharp where it has an edge.
  return toCreasedNormals(geometry, 0.55);
}

/** A flat four-cornered panel. Corners run anticlockwise seen from outside. */
function quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c, a, c, d].flat(), 3));
  geometry.setAttribute(
    "uv",
    new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2),
  );
  geometry.computeVertexNormals();
  return geometry;
}

function wheelGeometry() {
  const tyre = new THREE.LatheGeometry(
    [
      [0.3, -0.16],
      [0.46, -0.17],
      [0.515, -0.13],
      [0.52, -0.05],
      [0.505, -0.045],
      [0.505, 0.045],
      [0.52, 0.05],
      [0.515, 0.13],
      [0.46, 0.17],
      [0.3, 0.16],
    ].map(([radius, y]) => new THREE.Vector2(radius, y)),
    40,
  ).rotateX(Math.PI / 2);

  const rimParts: THREE.BufferGeometry[] = [
    new THREE.CylinderGeometry(0.31, 0.31, 0.3, 32, 1, true).rotateX(Math.PI / 2),
    new THREE.TorusGeometry(0.3, 0.022, 8, 40).translate(0, 0, 0.155),
    new THREE.CylinderGeometry(0.27, 0.3, 0.05, 32).rotateX(Math.PI / 2).translate(0, 0, 0.07),
    new THREE.CylinderGeometry(0.1, 0.13, 0.14, 20).rotateX(Math.PI / 2).translate(0, 0, 0.13),
  ];
  for (let bolt = 0; bolt < 10; bolt++) {
    const angle = (bolt / 10) * Math.PI * 2;
    rimParts.push(
      new THREE.CylinderGeometry(0.018, 0.018, 0.05, 6)
        .rotateX(Math.PI / 2)
        .translate(Math.cos(angle) * 0.18, Math.sin(angle) * 0.18, 0.11),
    );
  }
  return { tyre, rim: merge(rimParts) };
}

export function createTruck(logo: HTMLImageElement | null): Truck {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const paintwork = new THREE.MeshPhysicalMaterial({
    color: 0x1d2125,
    metalness: 0.5,
    roughness: 0.32,
    clearcoat: 0.45,
    clearcoatRoughness: 0.38,
  });
  const panel = new THREE.MeshPhysicalMaterial({
    color: 0x2a2f34,
    metalness: 0.4,
    roughness: 0.38,
    clearcoat: 0.3,
    clearcoatRoughness: 0.5,
  });
  const gold = new THREE.MeshStandardMaterial({
    color: 0xd8a531,
    metalness: 0.9,
    roughness: 0.28,
  });
  const alloy = new THREE.MeshStandardMaterial({
    color: 0xb8bcc0,
    metalness: 0.95,
    roughness: 0.3,
  });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.85 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x08090a, roughness: 0.55, metalness: 0.3 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x05070a,
    metalness: 0.1,
    roughness: 0.05,
    clearcoat: 1,
    envMapIntensity: 1.6,
  });
  const inside = new THREE.MeshStandardMaterial({ color: 0x8d8578, roughness: 0.75 });

  // --- Cab ---------------------------------------------------------------
  body.add(solid(extrude(cabProfile(), 2.44, 0.07), paintwork));

  const deflector = new THREE.Shape();
  deflector.moveTo(2.75, 3.25);
  deflector.lineTo(4.55, 3.25);
  deflector.quadraticCurveTo(3.6, 3.55, 2.95, 4.02);
  deflector.lineTo(2.75, 4.02);
  deflector.closePath();
  body.add(solid(extrude(deflector, 2.2, 0.05), paintwork));

  const sideWindow = (side: 1 | -1) => {
    const z = side * 1.226;
    const corners: Vec3[] = [
      [3.5, 1.86, z],
      [5.02, 1.8, z],
      [4.78, 2.82, z],
      [3.5, 2.86, z],
    ];
    const [a, b, c, d] = side === 1 ? corners : [corners[1], corners[0], corners[3], corners[2]];
    return quad(a, b, c, d);
  };
  body.add(
    solid(
      merge([
        quad([5.415, 1.7, 1.08], [5.415, 1.7, -1.08], [5.125, 2.84, -1.0], [5.125, 2.84, 1.0]),
        sideWindow(1),
        sideWindow(-1),
      ]),
      glass,
      { cast: false },
    ),
  );

  const grille: THREE.BufferGeometry[] = [
    box([0.05, 0.62, 1.5], [5.4, 1.2, 0], 0.02),
    box([0.34, 0.34, 2.5], [5.26, 0.56, 0], 0.08),
    // Wipers and sun visor.
    box([0.03, 0.03, 0.8], [5.42, 1.74, 0.45]),
    box([0.03, 0.03, 0.8], [5.42, 1.74, -0.45]),
    box([0.42, 0.05, 2.2], [5.2, 2.98, 0], 0.02),
    // Chassis, side skirts and arches.
    box([9.6, 0.24, 0.9], [-0.1, 0.82, 0]),
    box([3.6, 0.42, 0.06], [0.55, 0.74, 1.18], 0.02),
    box([3.6, 0.42, 0.06], [0.55, 0.74, -1.18], 0.02),
    box([0.12, 0.2, 2.4], [-4.95, 0.62, 0], 0.03),
  ];
  for (const x of AXLES) {
    for (const side of [1, -1]) {
      grille.push(
        new THREE.TorusGeometry(0.62, 0.05, 8, 24, Math.PI).translate(x, WHEEL_RADIUS, side * 1.2),
      );
    }
  }
  for (const side of [1, -1]) {
    grille.push(
      box([0.12, 0.62, 0.26], [5.3, 2.32, side * 1.52], 0.05),
      box([0.05, 0.05, 0.34], [5.18, 2.66, side * 1.34]),
      box([0.5, 0.08, 0.1], [3.3, 0.62, side * 1.2], 0.02),
      box([0.5, 0.08, 0.1], [3.3, 0.98, side * 1.2], 0.02),
    );
  }
  body.add(solid(merge(grille), trim));

  const chrome: THREE.BufferGeometry[] = [];
  for (let bar = 0; bar < 5; bar++) {
    chrome.push(box([0.04, 0.022, 1.42], [5.435, 0.98 + bar * 0.11, 0], 0.008));
  }
  for (const side of [1, -1]) {
    chrome.push(
      box([0.18, 0.035, 0.035], [3.72, 1.62, side * 1.245], 0.01),
      new THREE.CylinderGeometry(0.27, 0.27, 1.1, 28)
        .rotateZ(Math.PI / 2)
        .translate(-1.5 + 3.9, 0.72, side * 0.95),
    );
  }
  body.add(solid(merge(chrome), alloy));

  // --- Cargo box ----------------------------------------------------------
  body.add(
    solid(
      merge([
        box([7.6, 2.72, 0.05], [-1.2, 2.58, 1.235]),
        box([7.6, 2.72, 0.05], [-1.2, 2.58, -1.235]),
        box([7.6, 0.06, 2.5], [-1.2, 3.95, 0]),
        box([0.06, 2.72, 2.5], [2.58, 2.58, 0]),
      ]),
      panel,
    ),
  );
  body.add(
    solid(
      merge([
        box([7.5, 0.06, 2.42], [-1.2, 1.18, 0]),
        box([7.5, 2.6, 0.02], [-1.2, 2.55, 1.2]),
        box([7.5, 2.6, 0.02], [-1.2, 2.55, -1.2]),
        box([0.02, 2.6, 2.4], [2.53, 2.55, 0]),
      ]),
      inside,
    ),
  );

  const rails: THREE.BufferGeometry[] = [];
  for (const side of [1, -1]) {
    rails.push(
      box([7.64, 0.09, 0.04], [-1.2, 3.93, side * 1.265], 0.012),
      box([7.64, 0.12, 0.04], [-1.2, 1.25, side * 1.265], 0.012),
      box([0.08, 2.72, 0.05], [-4.97, 2.58, side * 1.25], 0.012),
      box([0.08, 2.72, 0.05], [2.57, 2.58, side * 1.25], 0.012),
    );
    // Upright seams either side of the logo.
    for (const x of [-4.3, -3.6, -2.9, 0.5, 1.2, 1.9]) {
      rails.push(box([0.025, 2.5, 0.012], [x, 2.59, side * 1.266]));
    }
  }
  rails.push(
    box([0.07, 0.08, 2.52], [-4.98, 3.94, 0], 0.012),
    box([0.09, 0.1, 2.52], [-4.98, 1.2, 0], 0.012),
  );
  body.add(solid(merge(rails), alloy));
  body.add(
    solid(
      merge([
        box([7.5, 0.035, 0.012], [-1.2, 1.42, 1.268]),
        box([7.5, 0.035, 0.012], [-1.2, 1.42, -1.268]),
        box([2.0, 0.035, 0.012], [4.1, 1.42, 1.228]),
        box([2.0, 0.035, 0.012], [4.1, 1.42, -1.228]),
      ]),
      gold,
    ),
  );

  if (logo) {
    const map = paint(1080, 900, (context) => context.drawImage(logo, 0, 0, 1080, 900));
    // A little light of its own, as reflective vehicle lettering has.
    const decal = new THREE.MeshStandardMaterial({
      map,
      emissiveMap: map,
      emissive: 0xffffff,
      emissiveIntensity: 0.34,
      transparent: true,
      roughness: 0.4,
      metalness: 0.2,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    for (const side of [1, -1]) {
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.08), decal);
      plate.position.set(-1.2, 2.66, side * 1.275);
      if (side === -1) plate.rotation.y = Math.PI;
      body.add(plate);
    }
  }

  // --- Rear doors ---------------------------------------------------------
  const doors = [1, -1].map((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(-5.02, 2.58, side * 1.22);
    const z = -side * 0.605;
    pivot.add(
      solid(box([0.05, 2.66, 1.2], [0, 0, z], 0.015), panel),
      solid(
        merge([
          box([0.03, 2.6, 0.03], [-0.045, 0, -side * 0.36]),
          box([0.03, 2.6, 0.03], [-0.045, 0, -side * 0.94]),
          box([0.05, 0.05, 0.3], [-0.06, -0.5, -side * 0.5], 0.012),
          box([0.05, 0.05, 0.3], [-0.06, -0.5, -side * 0.86], 0.012),
        ]),
        alloy,
      ),
    );
    body.add(pivot);
    return { pivot, side };
  });

  // --- Wheels -------------------------------------------------------------
  const { tyre, rim } = wheelGeometry();
  const wheels: THREE.Object3D[] = [];
  for (const x of AXLES) {
    for (const side of [1, -1]) {
      const wheel = new THREE.Group();
      wheel.position.set(x, WHEEL_RADIUS, side * 1.04);
      const spin = new THREE.Group();
      spin.add(solid(tyre, rubber), solid(rim, alloy));
      if (side === -1) wheel.rotation.y = Math.PI;
      wheel.add(spin);
      wheel.userData.turn = side;
      wheels.push(spin);
      root.add(wheel);
      spin.userData.turn = side;
    }
  }

  // --- Lights -------------------------------------------------------------
  const lamp = (color: number) =>
    new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: 0 });
  const white = lamp(0xfff0d2);
  const amber = lamp(0xffa62b);
  const red = lamp(0xff2412);
  const cabin = lamp(0xffdfad);

  const whites: THREE.BufferGeometry[] = [];
  const ambers: THREE.BufferGeometry[] = [];
  const reds: THREE.BufferGeometry[] = [];
  for (const side of [1, -1]) {
    whites.push(
      box([0.08, 0.13, 0.36], [5.38, 0.98, side * 0.96], 0.03),
      box([0.05, 0.022, 0.42], [5.41, 0.86, side * 0.95], 0.008),
    );
    reds.push(
      box([0.05, 0.11, 0.36], [-5.03, 0.68, side * 0.98], 0.02),
      box([0.04, 0.05, 0.16], [-5.03, 3.95, side * 1.05], 0.01),
    );
    for (let x = -4.6; x < 2.6; x += 1.15) {
      ambers.push(box([0.11, 0.04, 0.02], [x, 1.25, side * 1.292], 0.006));
      ambers.push(box([0.11, 0.035, 0.02], [x, 3.93, side * 1.292], 0.006));
    }
  }
  for (const z of [-0.8, -0.4, 0, 0.4, 0.8]) {
    ambers.push(box([0.05, 0.05, 0.13], [5.02, 3.16, z], 0.01));
  }
  body.add(
    solid(merge(whites), white, { cast: false }),
    solid(merge(ambers), amber, { cast: false }),
    solid(merge(reds), red, { cast: false }),
    solid(box([5.6, 0.03, 0.12], [-1.8, 3.88, 0]), cabin, { cast: false }),
  );

  const glow = glowTexture();
  const halos = [
    { sprite: halo(glow, 0xffc87a, 1.8, 0, false), at: [5.45, 0.98, 0.96], strength: 0.55 },
    { sprite: halo(glow, 0xffc87a, 1.8, 0, false), at: [5.45, 0.98, -0.96], strength: 0.55 },
    { sprite: halo(glow, 0xff2a14, 1.5, 0, false), at: [-5.05, 0.68, 0.98], strength: 0.6 },
    { sprite: halo(glow, 0xff2a14, 1.5, 0, false), at: [-5.05, 0.68, -0.98], strength: 0.6 },
  ];
  for (const { sprite, at } of halos) {
    sprite.position.set(at[0], at[1], at[2]);
    body.add(sprite);
  }

  return {
    root,
    update({ doors: open, lights, distance, camera }) {
      for (const { pivot, side } of doors) pivot.rotation.y = side * DOOR_OPEN * open;
      for (const wheel of wheels) {
        wheel.rotation.z = (-distance / WHEEL_RADIUS) * wheel.userData.turn;
      }
      // Springs: the body floats a little once the truck is moving.
      body.position.y = Math.sin(distance * 0.55) * 0.012 * lights;
      white.emissiveIntensity = 0.05 + 5 * lights;
      amber.emissiveIntensity = 0.4 + 2.6 * lights;
      red.emissiveIntensity = 0.3 + 3 * lights;
      cabin.emissiveIntensity = 1.7 * open;
      for (const { sprite, strength } of halos) {
        // Lamps shine forwards or backwards: no halo when seen from behind.
        const { x, y, z } = sprite.position;
        const facing =
          ((camera.x - x) * Math.sign(x)) / Math.hypot(camera.x - x, camera.y - y, camera.z - z);
        sprite.material.opacity = strength * lights * ramp(facing, -0.05, 0.4);
      }
    },
  };
}
