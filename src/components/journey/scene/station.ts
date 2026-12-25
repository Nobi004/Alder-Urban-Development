import * as THREE from "three";
import { box, glowTexture, halo, merge, paint, seeded, solid } from "./kit";

export interface Station {
  root: THREE.Group;
  /** `flow`: 0 to 1, how far the fuel has run through the hose. */
  update(flow: number, seconds: number): void;
}

/** Shelves seen through the shop window. */
function shopFront(): THREE.CanvasTexture {
  const random = seeded(47);
  return paint(1024, 256, (context) => {
    const gradient = context.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, "#ffe7bd");
    gradient.addColorStop(1, "#b98848");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 1024, 256);
    const goods = ["#c8452d", "#e0a02c", "#5f8a3a", "#f2e6cf", "#37658c", "#8a4a2a"];
    for (let bay = 0; bay < 8; bay++) {
      const left = 14 + bay * 128;
      context.fillStyle = "#6b4a28";
      context.fillRect(left, 60, 100, 190);
      for (let shelf = 0; shelf < 4; shelf++) {
        for (let item = 0; item < 11; item++) {
          const height = 16 + random() * 18;
          context.fillStyle = goods[Math.floor(random() * goods.length)];
          context.fillRect(left + 3 + item * 8.8, 104 + shelf * 46 - height, 7, height);
        }
        context.fillStyle = "#e9d2a4";
        context.fillRect(left, 104 + shelf * 46, 100, 4);
      }
      context.fillStyle = "#1a1d20";
      context.fillRect(bay * 128, 0, 7, 256);
    }
  });
}

/** The truck stops in the middle of it, at the origin. */
export function createStation(logo: HTMLImageElement | null): Station {
  const root = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: 0x1a1d21, roughness: 0.4, metalness: 0.6 });
  const white = new THREE.MeshStandardMaterial({ color: 0xb9b4aa, roughness: 0.5 });
  const kerb = new THREE.MeshStandardMaterial({ color: 0x55534f, roughness: 0.85 });
  const gold = new THREE.MeshStandardMaterial({
    color: 0xd8a531,
    emissive: 0xf2b93c,
    emissiveIntensity: 1.25,
  });
  const lamp = new THREE.MeshStandardMaterial({
    color: 0x111111,
    emissive: 0xfff0d4,
    emissiveIntensity: 3,
  });
  const screen = new THREE.MeshStandardMaterial({
    color: 0x05070a,
    emissive: 0xffd98c,
    emissiveIntensity: 0.85,
  });

  const canopy: THREE.BufferGeometry[] = [box([22, 0.8, 14], [0, 5.95, 0], 0.08)];
  const posts: THREE.BufferGeometry[] = [];
  const islands: THREE.BufferGeometry[] = [];
  const pumps: THREE.BufferGeometry[] = [];
  const caps: THREE.BufferGeometry[] = [];
  const screens: THREE.BufferGeometry[] = [];
  const lamps: THREE.BufferGeometry[] = [];
  const strips = [
    box([22.1, 0.1, 0.06], [0, 5.66, 7.03]),
    box([22.1, 0.1, 0.06], [0, 5.66, -7.03]),
    box([0.06, 0.1, 14.1], [11.03, 5.66, 0]),
    box([0.06, 0.1, 14.1], [-11.03, 5.66, 0]),
  ];
  const hoses: THREE.BufferGeometry[] = [];

  for (const side of [1, -1]) {
    islands.push(box([8.4, 0.18, 1.1], [0.6, 0.09, side * 3.3], 0.05));
    for (const x of [-6.6, 7.4]) {
      posts.push(
        box([0.42, 5.6, 0.42], [x, 2.8, side * 3.3], 0.05),
        box([1.1, 0.2, 1.1], [x, 0.1, side * 3.3], 0.05),
      );
      caps.push(box([0.46, 0.06, 0.46], [x, 1.5, side * 3.3], 0.01));
    }
    for (const x of [-1.4, 3.1]) {
      pumps.push(
        box([0.95, 1.75, 0.56], [x, 1.05, side * 3.3], 0.08),
        box([1.05, 0.32, 0.6], [x, 2.12, side * 3.3], 0.06),
      );
      caps.push(box([1.07, 0.045, 0.62], [x, 1.93, side * 3.3], 0.01));
      for (const face of [1, -1]) {
        const z = side * 3.3 + face * 0.285;
        screens.push(box([0.5, 0.3, 0.02], [x, 1.5, z], 0.008));
        for (const grip of [-0.3, 0, 0.3]) {
          hoses.push(
            box([0.09, 0.26, 0.09], [x + grip, 1.08, z], 0.02),
            new THREE.TubeGeometry(
              new THREE.CatmullRomCurve3([
                new THREE.Vector3(x + grip, 0.98, z),
                new THREE.Vector3(x + grip + 0.05, 0.42, z + face * 0.12),
                new THREE.Vector3(x + grip + 0.14, 0.46, z + face * 0.05),
                new THREE.Vector3(x + grip + 0.13, 1.8, z),
              ]),
              18,
              0.018,
              6,
            ),
          );
        }
      }
    }
  }
  for (const x of [-7.6, -2.6, 2.6, 7.6]) {
    for (const z of [-4.6, 0, 4.6]) lamps.push(box([2.2, 0.03, 0.9], [x, 5.54, z]));
  }

  // The shop behind the forecourt.
  const shop = [box([24, 4.4, 7], [1, 2.2, 16.6], 0.06), box([25, 0.5, 8.4], [1, 4.5, 16.2], 0.06)];
  strips.push(box([25.1, 0.09, 0.06], [1, 4.28, 11.98]));
  const windowMap = shopFront();
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(21, 2.9).rotateY(Math.PI).translate(1, 1.75, 13.08),
    new THREE.MeshStandardMaterial({
      color: 0x080808,
      emissive: 0xffffff,
      emissiveMap: windowMap,
      emissiveIntensity: 1.25,
      roughness: 0.2,
    }),
  );

  // Too sharp for a wet road, so they are left out of the reflection.
  const lights = solid(merge(lamps), lamp, { cast: false, receive: false });
  lights.userData.unmirrored = true;

  root.add(
    solid(merge([...canopy, ...shop]), dark, { cast: false }),
    solid(merge(posts), white),
    solid(merge(islands), kerb),
    solid(merge(pumps), white),
    solid(merge(caps), gold, { cast: false }),
    solid(merge(screens), screen, { cast: false }),
    solid(merge(hoses), new THREE.MeshStandardMaterial({ color: 0x0a0a0b, roughness: 0.6 })),
    lights,
    solid(merge(strips), gold, { cast: false }),
    glass,
  );

  // Sign at the roadside, with the logo and nothing else: no prices.
  const sign = new THREE.Group();
  sign.position.set(15.5, 0, 4.5);
  sign.add(
    solid(merge([box([0.5, 8, 2.9], [0, 4, 0], 0.08)]), dark, { cast: false }),
    solid(
      merge([box([0.54, 0.09, 2.94], [0, 7.85, 0]), box([0.54, 0.09, 2.94], [0, 4.7, 0])]),
      gold,
      {
        cast: false,
      },
    ),
  );
  if (logo) {
    const map = paint(720, 600, (context) => context.drawImage(logo, 0, 0, 720, 600));
    const face = new THREE.MeshBasicMaterial({ map, transparent: true });
    for (const side of [1, -1]) {
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.17), face);
      plate.position.set(side * 0.27, 6.28, 0);
      plate.rotation.y = (side * Math.PI) / 2;
      sign.add(plate);
      const over = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 2.58), face);
      over.position.set(-3 + 6 * (side === 1 ? 0 : 1), 5.95, side * 7.05);
      over.scale.setScalar(0.26);
      if (side === -1) over.rotation.y = Math.PI;
      root.add(over);
    }
  }
  root.add(sign);

  // The hose to the truck. Gold runs along it, as it does along the road.
  const run = new THREE.CatmullRomCurve3([
    new THREE.Vector3(3.1, 1.15, -3),
    new THREE.Vector3(3.05, 0.55, -2.5),
    new THREE.Vector3(2.85, 0.42, -1.9),
    new THREE.Vector3(2.62, 0.8, -1.5),
    new THREE.Vector3(2.55, 0.95, -1.24),
  ]);
  const SEGMENTS = 64;
  const pipe = solid(
    new THREE.TubeGeometry(run, SEGMENTS, 0.028, 8),
    new THREE.MeshStandardMaterial({ color: 0x0d0d0e, roughness: 0.5 }),
  );
  const fuelMaterial = new THREE.MeshStandardMaterial({
    color: 0xd8a531,
    emissive: 0xffbf45,
    emissiveIntensity: 3,
  });
  const fuelGeometry = new THREE.TubeGeometry(run, SEGMENTS, 0.034, 8);
  const fuel = new THREE.Mesh(fuelGeometry, fuelMaterial);
  const spark = halo(glowTexture(), 0xffc861, 0.9, 0);
  root.add(pipe, fuel, spark);

  return {
    root,
    update(flow, seconds) {
      pipe.visible = fuel.visible = flow > 0 && flow < 1;
      const filled = Math.min(1, flow * 2.4);
      fuelGeometry.setDrawRange(0, Math.floor(SEGMENTS * filled) * 8 * 6);
      fuelMaterial.emissiveIntensity = 2.6 + Math.sin(seconds * 5) * 0.5;
      run.getPoint(filled, spark.position);
      spark.material.opacity = pipe.visible ? 0.7 : 0;
    },
  };
}
