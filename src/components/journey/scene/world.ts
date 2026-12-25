import * as THREE from "three";
import { box, glowTexture, halo, merge, paint, seeded, solid } from "./kit";

const POLE_GAP = 26;
const POLES = 9;
const CITY_SPAN = 420;
const DASH_GAP = 9;
const DASHES = 46;

export interface World {
  /** Copies of these are drawn upside down under the wet road. */
  reflected: THREE.Object3D[];
  root: THREE.Group;
  sky: THREE.Group;
  /** Shadow of the truck. Turns with it. */
  shade: THREE.Mesh;
  update(state: {
    /** Metres rolled in all, for everything that repeats along the road. */
    distance: number;
    dockX: number;
    /** How far the road lies to the left of the truck. */
    aside: number;
    night: number;
    /** 1 shows the golden sky of the grove. */
    day: number;
    reel: number;
  }): void;
}

type Stop = [at: number, color: string];

function skyMesh(stops: readonly Stop[], radius: number) {
  const map = paint(16, 512, (context) => {
    const gradient = context.createLinearGradient(0, 0, 0, 512);
    for (const [at, color] of stops) gradient.addColorStop(at, color);
    context.fillStyle = gradient;
    context.fillRect(0, 0, 16, 512);
  });
  return new THREE.Mesh(
    new THREE.SphereGeometry(radius, 32, 32),
    new THREE.MeshBasicMaterial({
      map,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
      transparent: true,
    }),
  );
}

const NIGHT_SKY: readonly Stop[] = [
  [0, "#020307"],
  [0.3, "#060a14"],
  [0.42, "#131a28"],
  [0.475, "#3a2f2c"],
  [0.5, "#7a4d22"],
  [0.52, "#0b0a0a"],
  [1, "#020202"],
];
const GOLDEN_SKY: readonly Stop[] = [
  [0, "#33465f"],
  [0.25, "#6d6f78"],
  [0.38, "#b98a62"],
  [0.46, "#e9ac5d"],
  [0.5, "#ffd694"],
  [0.52, "#7d5a34"],
  [1, "#3a2a18"],
];

function shadeTexture(): THREE.CanvasTexture {
  return paint(256, 96, (context) => {
    context.filter = "blur(12px)";
    context.fillStyle = "rgba(0,0,0,0.92)";
    context.fillRect(24, 22, 208, 52);
  });
}

/** Wet asphalt: mostly rough, with smooth patches where water stands. */
function roadMaps() {
  const random = seeded(3);
  const roughnessMap = paint(
    512,
    512,
    (context) => {
      context.fillStyle = "rgb(0,150,0)";
      context.fillRect(0, 0, 512, 512);
      for (let grain = 0; grain < 16000; grain++) {
        const level = 90 + random() * 150;
        context.fillStyle = `rgba(0,${level},0,0.5)`;
        context.fillRect(random() * 512, random() * 512, 1.4, 1.4);
      }
      for (let pool = 0; pool < 16; pool++) {
        const [x, y, size] = [random() * 512, random() * 512, 30 + random() * 90];
        const gradient = context.createRadialGradient(x, y, 0, x, y, size);
        gradient.addColorStop(0, "rgba(0,40,0,0.75)");
        gradient.addColorStop(1, "rgba(0,40,0,0)");
        context.fillStyle = gradient;
        context.fillRect(0, 0, 512, 512);
      }
    },
    { color: false, repeat: [40, 40] },
  );
  const bumpMap = paint(
    512,
    512,
    (context) => {
      context.fillStyle = "#777";
      context.fillRect(0, 0, 512, 512);
      for (let grain = 0; grain < 26000; grain++) {
        const level = Math.round(60 + random() * 140);
        context.fillStyle = `rgb(${level},${level},${level})`;
        context.fillRect(random() * 512, random() * 512, 1.6, 1.6);
      }
    },
    { color: false, repeat: [90, 90] },
  );
  return { roughnessMap, bumpMap };
}

function cityMesh(): THREE.Group {
  const random = seeded(41);
  const windows = paint(256, 512, (context) => {
    context.fillStyle = "#000";
    context.fillRect(0, 0, 256, 512);
    for (let y = 8; y < 504; y += 12) {
      for (let x = 6; x < 250; x += 10) {
        if (random() > 0.34) continue;
        const warm = random() > 0.25;
        context.fillStyle = warm
          ? `rgba(255,${170 + random() * 50},${90 + random() * 50},${0.25 + random() * 0.75})`
          : `rgba(170,200,255,${0.2 + random() * 0.4})`;
        context.fillRect(x, y, 5, 6);
      }
    }
  });
  const count = 190;
  const mesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
    new THREE.MeshStandardMaterial({
      color: 0x0a0d13,
      emissive: 0xffffff,
      emissiveMap: windows,
      emissiveIntensity: 1.1,
      roughness: 0.9,
    }),
    count,
  );
  const matrix = new THREE.Matrix4();
  for (let index = 0; index < count; index++) {
    const far = random();
    const width = 9 + random() * 14;
    const height = 6 + random() ** 2.2 * 62 * (0.5 + far);
    // Kept clear of the road, which runs along x.
    const side = random() > 0.42 ? -1 : 1;
    matrix.makeScale(width, height, width);
    matrix.setPosition(
      (index / count - 0.5) * CITY_SPAN + random() * 8,
      0,
      side * (72 + far * 100),
    );
    mesh.setMatrixAt(index, matrix);
  }
  mesh.frustumCulled = false;
  // A second copy ahead of the first, so the skyline never runs out.
  const ahead = mesh.clone();
  ahead.frustumCulled = false;
  ahead.position.x = CITY_SPAN;
  return new THREE.Group().add(mesh, ahead);
}

function dock(): THREE.Group {
  const group = new THREE.Group();
  const random = seeded(17);
  const steel = new THREE.MeshStandardMaterial({
    color: 0x1c1f22,
    roughness: 0.55,
    metalness: 0.6,
  });
  const concrete = new THREE.MeshStandardMaterial({ color: 0x2c2b29, roughness: 0.9 });
  const carton = new THREE.MeshStandardMaterial({ color: 0x9a7448, roughness: 0.85 });
  const pallet = new THREE.MeshStandardMaterial({ color: 0x7d5c38, roughness: 0.9 });
  const tube = new THREE.MeshStandardMaterial({
    color: 0x111111,
    emissive: 0xffd9a0,
    emissiveIntensity: 5,
  });

  const frame: THREE.BufferGeometry[] = [];
  const tubes: THREE.BufferGeometry[] = [];
  for (let x = -27; x <= -3; x += 6) {
    frame.push(
      box([0.32, 7, 0.32], [x, 3.5, -7.4], 0.03),
      box([0.24, 0.42, 17], [x, 6.9, 0.4], 0.02),
    );
    for (const z of [-4.6, 0]) tubes.push(box([3.4, 0.05, 0.1], [x + 3, 6.55, z]));
  }
  frame.push(box([27, 0.16, 17], [-15, 7.2, 0.4]));

  // Ribbed walls behind the racking keep the eye on the crates.
  const walls: THREE.BufferGeometry[] = [
    box([28, 7.2, 0.1], [-15, 3.6, -10.1]),
    box([0.1, 7.2, 8.6], [-29, 3.6, -5.9]),
    box([0.1, 7.2, 6.4], [-29, 3.6, 6.6]),
    box([0.1, 3, 5], [-29, 5.7, 0.9]),
  ];
  for (let x = -28.8; x < -1.2; x += 0.6) walls.push(box([0.22, 7.2, 0.08], [x, 3.6, -10.02]));
  for (let z = -10; z < 9.6; z += 0.6) {
    if (Math.abs(z - 0.9) > 2.6) walls.push(box([0.08, 7.2, 0.22], [-28.92, 3.6, z]));
  }

  // Racking along the far side and the back, full of cartons.
  const cartons: THREE.BufferGeometry[] = [];
  const shelf = (x: number, z: number, alongX: boolean) => {
    for (let level = 0; level < 3; level++) {
      const y = 0.2 + level * 1.75;
      frame.push(box(alongX ? [3, 0.09, 1.2] : [1.2, 0.09, 3], [x, y, z]));
      for (let slot = -1; slot <= 1; slot++) {
        if (random() < 0.14) continue;
        const height = 0.7 + random() * 0.6;
        const offset = slot * 0.95;
        cartons.push(
          box(
            [0.82, height, 0.82],
            [x + (alongX ? offset : 0), y + 0.05 + height / 2, z + (alongX ? 0 : offset)],
            0.015,
          ),
        );
      }
    }
    for (const end of [-1.5, 1.5]) {
      for (const deep of [-0.55, 0.55]) {
        frame.push(
          box([0.09, 5.4, 0.09], [x + (alongX ? end : deep), 2.7, z + (alongX ? deep : end)]),
        );
      }
    }
  };
  for (let x = -25; x < -4; x += 3.3) shelf(x, -9, true);
  for (const z of [-6, -2.9, 7.2]) shelf(-27.5, z, false);

  const pallets: THREE.BufferGeometry[] = [];
  const palletAt = (x: number, y: number, z: number, length: number, width: number) => {
    for (let board = 0; board < 6; board++) {
      pallets.push(
        box([length, 0.025, width / 7.5], [x, y + 0.135, z + (board / 5 - 0.5) * width * 0.87]),
      );
    }
    for (const offset of [-0.42, 0, 0.42]) {
      pallets.push(box([0.1, 0.11, width], [x + offset * length, y + 0.065, z]));
    }
  };
  palletAt(-9.4, 0, -3.09, 3.05, 2.4);
  // The opening crate stands on a short stack of its own.
  for (let level = 0; level < 5; level++) palletAt(-9.3, level * 0.138, 0.9, 1.05, 1.25);

  const floor = solid(box([29, 0.02, 18], [-15.5, 0.012, 0]), concrete, { cast: false });
  const lines = solid(
    merge([
      box([14, 0.012, 0.11], [-12.5, 0.03, 1.95]),
      box([14, 0.012, 0.11], [-12.5, 0.03, -1.6]),
    ]),
    new THREE.MeshStandardMaterial({ color: 0xd8a531, roughness: 0.6 }),
    { cast: false },
  );

  group.add(
    solid(merge(frame), steel),
    solid(
      merge(walls),
      new THREE.MeshStandardMaterial({ color: 0x2b2e31, roughness: 0.7, metalness: 0.3 }),
    ),
    solid(merge(cartons), carton),
    solid(merge(pallets), pallet),
    solid(merge(tubes), tube, { cast: false, receive: false }),
    floor,
    lines,
  );
  return group;
}

export function createWorld(): World {
  const root = new THREE.Group();
  const night = skyMesh(NIGHT_SKY, 380);
  const golden = skyMesh(GOLDEN_SKY, 376);
  golden.renderOrder = -1;
  night.renderOrder = -2;
  const sunDisc = halo(glowTexture(), 0xffc67a, 230, 0);
  sunDisc.position.set(330, 34, -95);
  sunDisc.renderOrder = -1;
  const sky = new THREE.Group().add(night, golden, sunDisc);
  const maps = roadMaps();

  // Slightly see-through, so the mirrored scene below shines up like a wet road.
  const road = solid(
    new THREE.PlaneGeometry(800, 800).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: 0x15171a,
      ...maps,
      bumpScale: 1.4,
      transparent: true,
      opacity: 0.86,
    }),
    { cast: false },
  );
  road.renderOrder = 1;
  root.add(road);

  // Dark patch under the truck, where no light gets in.
  const shade = new THREE.Mesh(
    new THREE.PlaneGeometry(12.6, 4).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: shadeTexture(),
      transparent: true,
      opacity: 1,
      depthWrite: false,
    }),
  );
  shade.position.set(0.1, 0.02, 0);
  shade.renderOrder = 2;

  // Lane markings. The middle one is the site's gold line.
  const white = new THREE.MeshStandardMaterial({ color: 0x9a978f, roughness: 0.6 });
  const edges = solid(
    merge([box([760, 0.012, 0.13], [0, 0.012, -2.5]), box([760, 0.012, 0.13], [0, 0.012, 6.1])]),
    white,
    { cast: false },
  );
  root.add(edges);
  const dashes = new THREE.InstancedMesh(
    new THREE.BoxGeometry(4, 0.014, 0.15),
    new THREE.MeshStandardMaterial({
      color: 0xd8a531,
      emissive: 0xf2b93c,
      emissiveIntensity: 1.1,
    }),
    DASHES,
  );
  dashes.frustumCulled = false;
  const matrix = new THREE.Matrix4();
  for (let index = 0; index < DASHES; index++) {
    matrix.makeTranslation((index - 14) * DASH_GAP, 0.014, 1.85);
    dashes.setMatrixAt(index, matrix);
  }
  root.add(dashes);

  // Street lamps on the far side, their arms over the road.
  const lamps = new THREE.Group();
  const poleGeometry = merge([
    new THREE.CylinderGeometry(0.06, 0.1, 7.6, 10).translate(0, 3.8, -4.6),
    box([0.08, 0.08, 2.6], [0, 7.55, -3.35]),
    box([0.34, 0.1, 0.8], [0, 7.5, -2.2], 0.03),
  ]);
  const poleMaterial = new THREE.MeshStandardMaterial({
    color: 0x1a1c1f,
    roughness: 0.5,
    metalness: 0.7,
  });
  const headGeometry = box([0.26, 0.02, 0.66], [0, 7.44, -2.2]);
  const headMaterial = new THREE.MeshStandardMaterial({
    color: 0x111111,
    emissive: 0xffc26b,
    emissiveIntensity: 9,
  });
  const glow = glowTexture();
  const poles = Array.from({ length: POLES }, () => {
    const pole = new THREE.Group();
    const light = halo(glow, 0xffb65a, 3.6, 0.55);
    light.position.set(0, 7.35, -2.2);
    pole.add(solid(poleGeometry, poleMaterial), new THREE.Mesh(headGeometry, headMaterial), light);
    lamps.add(pole);
    return pole;
  });
  root.add(lamps);

  // A few real lights ride along with the lamps nearest the truck. They sweep
  // over its paint, which is what makes the drive feel fast.
  const sweeps = [0, 1, 2].map(() => {
    const light = new THREE.PointLight(0xffb766, 0, 24, 1.7);
    light.position.set(0, 6.4, 4.6);
    root.add(light);
    return light;
  });

  // Crash barrier on the far side of the road.
  const railPosts: THREE.BufferGeometry[] = [box([420, 0.3, 0.06], [0, 0.62, -6], 0.02)];
  for (let x = -200; x < 200; x += 4) railPosts.push(box([0.1, 0.62, 0.1], [x, 0.31, -6.06]));
  const rail = solid(merge(railPosts), poleMaterial, { cast: false });
  root.add(rail);

  const city = cityMesh();
  root.add(city);

  // The destination: warm light at the end of the road.
  const horizon = halo(glow, 0xffa848, 150, 0.5);
  horizon.position.set(300, 6, 0);
  root.add(horizon);

  const dockGroup = dock();
  // Shut once the crate is through: beyond it lies only the road.
  const gate = solid(
    box([0.08, 4.3, 5], [-29, 2.15, 0.9]),
    new THREE.MeshStandardMaterial({ color: 0x23272b, roughness: 0.6, metalness: 0.5 }),
    { cast: false },
  );
  dockGroup.add(gate);
  root.add(dockGroup);

  return {
    root,
    sky,
    shade,
    reflected: [lamps],
    update({ distance, dockX, aside, night, day, reel }) {
      golden.material.opacity = day;
      golden.visible = sunDisc.visible = day > 0.001;
      sunDisc.material.opacity = 0.75 * day;
      gate.visible = reel > 0.03;
      city.visible = reel > -0.06;
      dashes.visible = edges.visible = reel > -0.06;
      for (const line of [edges, dashes, rail, lamps, horizon]) line.position.z = -aside;
      maps.roughnessMap.offset.y = -(aside / 800) * 40;
      maps.bumpMap.offset.y = -(aside / 800) * 90;

      // On the side the camera is on: it crosses over at the end of the road.
      const side = THREE.MathUtils.lerp(4.6, -4.8, THREE.MathUtils.smoothstep(reel, 1, 1.08));
      const span = POLE_GAP * POLES;
      const passed = distance % span;
      const nearest: number[] = [];
      poles.forEach((pole, index) => {
        let x = index * POLE_GAP - passed;
        if (x < -span / 3) x += span;
        pole.position.x = x + 9;
        nearest.push(pole.position.x);
      });
      lamps.visible = night > 0.01;
      nearest.sort((a, b) => Math.abs(a) - Math.abs(b));
      sweeps.forEach((light, index) => {
        light.position.x = nearest[index];
        light.position.z = side - aside;
        // Fades at the edge, so a light changing poles is never seen to jump.
        const fade = 1 - THREE.MathUtils.smoothstep(Math.abs(nearest[index]), 20, 36);
        light.intensity = 80 * fade * night;
      });
      headMaterial.emissiveIntensity = 9 * night;
      for (const pole of poles) {
        (pole.children[2] as THREE.Sprite).material.opacity = 0.55 * night;
      }

      dashes.position.x = -(distance % DASH_GAP);
      rail.position.x = -(distance % 4);
      rail.visible = night > 0.2;
      city.position.x = -((distance * 0.16) % CITY_SPAN);
      maps.roughnessMap.offset.x = (distance / 800) * 40;
      maps.bumpMap.offset.x = (distance / 800) * 90;
      horizon.material.opacity = 0.5 * night;

      dockGroup.position.x = dockX;
      dockGroup.visible = dockX > -150;
    },
  };
}
