import * as THREE from "three";
import type { StockSpot } from "./cargo";
import { box, glowTexture, halo, merge, seeded, solid } from "./kit";

const ENTRY = -58;
const EXIT = -29.1;
const HEIGHT = 5.6;
/** The lane through the building, which the hero crate follows. */
const LANE = 0.9;
const LEVELS = [0.32, 1.72, 3.12];

/** Crates on the racks. Drawn by the cargo, which owns the crate models. */
export function coldStock(): StockSpot[] {
  const random = seeded(83);
  const spots: StockSpot[] = [];
  for (let x = ENTRY + 3.2; x < EXIT - 2; x += 1.32) {
    for (const z of [-3.6, 5.7]) {
      for (const y of LEVELS) {
        if (random() < 0.1) continue;
        spots.push({
          at: [x, y + 0.32, z + (random() - 0.5) * 0.1],
          kind: Math.floor(random() * 6),
          turn: Math.PI / 2 + (random() - 0.5) * 0.08,
        });
      }
    }
  }
  return spots;
}

export interface ColdStore {
  root: THREE.Group;
  update(crateX: number, seconds: number): void;
}

/** A chilled hall between the grove and the loading dock. */
export function createColdStore(light: boolean): ColdStore {
  const root = new THREE.Group();
  const middle = (ENTRY + EXIT) / 2;
  const length = EXIT - ENTRY;

  const panel = new THREE.MeshStandardMaterial({
    color: 0x8b98a1,
    roughness: 0.45,
    metalness: 0.25,
  });
  const outside = new THREE.MeshStandardMaterial({
    color: 0x4a4f55,
    roughness: 0.6,
    metalness: 0.4,
  });
  const steel = new THREE.MeshStandardMaterial({
    color: 0x39434b,
    roughness: 0.4,
    metalness: 0.75,
  });
  const floor = new THREE.MeshPhysicalMaterial({
    color: 0x3a4750,
    roughness: 0.28,
    clearcoat: 0.6,
    clearcoatRoughness: 0.25,
  });
  const tube = new THREE.MeshStandardMaterial({
    color: 0x111111,
    emissive: 0xbfe2ff,
    emissiveIntensity: 3.4,
  });
  const gold = new THREE.MeshStandardMaterial({
    color: 0xd8a531,
    emissive: 0xf2b93c,
    emissiveIntensity: 0.7,
  });

  const walls: THREE.BufferGeometry[] = [
    box([length, HEIGHT, 0.12], [middle, HEIGHT / 2, -4.7]),
    box([length, HEIGHT, 0.12], [middle, HEIGHT / 2, 6.9]),
    box([length, 0.12, 11.7], [middle, HEIGHT, 1.1]),
  ];
  for (let x = ENTRY + 1; x < EXIT; x += 1.2) {
    walls.push(
      box([0.05, HEIGHT, 0.03], [x, HEIGHT / 2, -4.62]),
      box([0.05, HEIGHT, 0.03], [x, HEIGHT / 2, 6.82]),
    );
  }

  // Front: a dark facade with a tall opening, trimmed in gold.
  const front: THREE.BufferGeometry[] = [
    box([0.3, 7.4, 15], [ENTRY, 3.7, -8.9]),
    box([0.3, 7.4, 15], [ENTRY, 3.7, 10.7]),
    box([0.3, 3.2, 4.8], [ENTRY, 5.8, LANE]),
  ];
  for (let z = -16; z < 18; z += 0.8) {
    if (Math.abs(z - LANE) > 2.7) front.push(box([0.1, 7.4, 0.3], [ENTRY - 0.18, 3.7, z]));
  }
  const trim = [
    box([0.12, 0.09, 4.9], [ENTRY - 0.2, 4.2, LANE]),
    box([0.12, 4.2, 0.09], [ENTRY - 0.2, 2.1, LANE - 2.4]),
    box([0.12, 4.2, 0.09], [ENTRY - 0.2, 2.1, LANE + 2.4]),
  ];

  const racks: THREE.BufferGeometry[] = [];
  for (const z of [-3.6, 5.7]) {
    for (const y of LEVELS) {
      for (const deep of [-0.5, 0.5]) {
        racks.push(box([length - 3, 0.09, 0.07], [middle, y, z + deep]));
      }
    }
    for (let x = ENTRY + 2.5; x < EXIT - 1; x += 2.64) {
      for (const deep of [-0.55, 0.55]) racks.push(box([0.08, 4.4, 0.08], [x, 2.2, z + deep]));
    }
  }

  const tubes: THREE.BufferGeometry[] = [];
  for (let x = ENTRY + 2.4; x < EXIT; x += 4.2) {
    tubes.push(
      box([2.6, 0.05, 0.12], [x, HEIGHT - 0.14, -1]),
      box([2.6, 0.05, 0.12], [x, HEIGHT - 0.14, 2.9]),
    );
  }

  root.add(
    solid(merge(walls), panel, { cast: false }),
    solid(merge(front), outside, { cast: false }),
    solid(merge(trim), gold, { cast: false }),
    solid(merge(racks), steel),
    solid(merge(tubes), tube, { cast: false, receive: false }),
    solid(box([length, 0.02, 11.6], [middle, 0.045, 1.1]), floor, { cast: false }),
  );

  // Coolers high on the wall. Their fans turn.
  const casing: THREE.BufferGeometry[] = [];
  const fans: THREE.Mesh[] = [];
  const blades = merge(
    [0, 1, 2, 3, 4].map((blade) =>
      box([0.17, 0.4, 0.02], [0, 0.24, 0])
        .rotateY(0.5)
        .rotateZ((blade / 5) * Math.PI * 2),
    ),
  );
  for (const x of [-52, -43, -34]) {
    casing.push(box([2.6, 0.9, 0.7], [x, 4.75, -4.2], 0.06));
    for (const offset of [-0.65, 0.65]) {
      casing.push(new THREE.TorusGeometry(0.47, 0.035, 8, 32).translate(x + offset, 4.75, -3.83));
      const fan = solid(blades, steel, { cast: false });
      fan.position.set(x + offset, 4.75, -3.82);
      fans.push(fan);
      root.add(fan);
    }
  }
  root.add(solid(merge(casing), panel, { cast: false }));

  // Strip curtain in the doorway. The strips swing as the crate comes through.
  const film = new THREE.MeshPhysicalMaterial({
    color: 0xcfe9ff,
    transparent: true,
    opacity: 0.2,
    roughness: 0.15,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const strip = new THREE.PlaneGeometry(0.44, 4.1).rotateY(Math.PI / 2).translate(0, -2.05, 0);
  const strips = Array.from({ length: 11 }, (_, index) => {
    const mesh = new THREE.Mesh(strip, film);
    mesh.position.set(ENTRY + 0.2, 4.15, LANE - 2.2 + index * 0.44);
    root.add(mesh);
    return mesh;
  });

  // Cold air lies along the floor.
  const glow = glowTexture();
  const random = seeded(19);
  const mist = Array.from({ length: light ? 12 : 26 }, () => {
    const cloud = halo(glow, 0x9fc6e4, 5 + random() * 4, 0.03);
    cloud.position.set(ENTRY + random() * length, 0.2 + random() * 0.5, -3 + random() * 8);
    cloud.scale.y *= 0.4;
    cloud.userData.x = cloud.position.x;
    root.add(cloud);
    return cloud;
  });

  return {
    root,
    update(crateX, seconds) {
      for (const fan of fans) fan.rotation.z = seconds * 7;
      const near = crateX - ENTRY;
      strips.forEach((mesh, index) => {
        const middleness = Math.max(0, 1 - Math.abs(index - 5) / 3.4);
        // Pushed open on the way in, then swinging to rest.
        const pushed = near > -1.4 && near < 5 ? Math.sin(((near + 1.4) / 6.4) * Math.PI) : 0;
        mesh.rotation.z = pushed * middleness * 1.45 + Math.sin(seconds * 1.3 + index) * 0.02;
      });
      mist.forEach((cloud, index) => {
        cloud.position.x = cloud.userData.x + Math.sin(seconds * 0.12 + index) * 1.6;
      });
    },
  };
}
