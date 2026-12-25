import * as THREE from "three";
import { merge, paint, seeded, solid, type Vec3 } from "./kit";

/** The tree above the hero crate. Its fruit falls from the front of the crown. */
export const HERO_TREE: Vec3 = [-92.4, 0, -1.7];
const CROWN = { radius: 1.85, height: 2.75 } as const;

/** A crown of folded leaves around a lumpy ball. */
function leaves(count: number, seed: number): THREE.BufferGeometry {
  const random = seeded(seed);
  const position: number[] = [];
  const normal: number[] = [];
  const color: number[] = [];
  const index: number[] = [];
  const out = new THREE.Vector3();
  const along = new THREE.Vector3();
  const side = new THREE.Vector3();
  const base = new THREE.Vector3();
  const tone = new THREE.Color();

  for (let leaf = 0; leaf < count; leaf++) {
    const up = random() * 2 - 1;
    const angle = random() * Math.PI * 2;
    const flat = Math.sqrt(1 - up * up);
    out.set(flat * Math.cos(angle), up, flat * Math.sin(angle));
    const lumps = 1 + 0.12 * Math.sin(angle * 3 + up * 4) + 0.08 * Math.sin(angle * 7 - up * 6);
    const depth = 0.8 + random() * 0.26;
    base.copy(out).multiplyScalar(CROWN.radius * lumps * depth);
    base.y = base.y * 0.88 + CROWN.height;

    along
      .set(random() - 0.5, random() - 0.75, random() - 0.5)
      .addScaledVector(out, 0.5)
      .normalize();
    side.crossVectors(along, out).normalize();
    const length = 0.17 + random() * 0.12;
    const width = length * 0.2;
    const start = position.length / 3;
    const push = (l: number, w: number, fold: number) => {
      position.push(
        base.x + along.x * l + side.x * w + out.x * fold,
        base.y + along.y * l + side.y * w + out.y * fold,
        base.z + along.z * l + side.z * w + out.z * fold,
      );
      normal.push(out.x + side.x * w * 9, out.y + side.y * w * 9, out.z + side.z * w * 9);
    };
    push(0, 0, 0);
    push(length * 0.3, width, 0.022);
    push(length * 0.3, -width, 0.022);
    push(length * 0.68, width * 0.82, 0.02);
    push(length * 0.68, -width * 0.82, 0.02);
    push(length, 0, -0.012);
    for (const [a, b, c] of [
      [0, 1, 2],
      [1, 3, 2],
      [2, 3, 4],
      [3, 5, 4],
    ]) {
      index.push(start + a, start + b, start + c);
    }

    // Lighter outside, darker inside.
    tone.setHSL(0.25 + random() * 0.05, 0.5, 0.07 + (depth - 0.8) * 0.45 + random() * 0.05);
    for (let corner = 0; corner < 6; corner++) color.push(tone.r, tone.g, tone.b);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
  geometry.setIndex(index);
  return geometry;
}

function fruit(count: number, detail: number, seed: number): THREE.BufferGeometry {
  const random = seeded(seed);
  return merge(
    Array.from({ length: count }, () => {
      const up = random() * 1.5 - 1;
      const angle = random() * Math.PI * 2;
      const flat = Math.sqrt(1 - up * up);
      const reach = CROWN.radius * (1 + random() * 0.08);
      return new THREE.SphereGeometry(0.1, detail, Math.round(detail * 0.7)).translate(
        flat * Math.cos(angle) * reach,
        up * reach * 0.88 + CROWN.height,
        flat * Math.sin(angle) * reach,
      );
    }),
  );
}

function trunk(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [
    new THREE.CylinderGeometry(0.11, 0.18, 1.5, 9).translate(0, 0.75, 0),
  ];
  for (let limb = 0; limb < 4; limb++) {
    parts.push(
      new THREE.CylinderGeometry(0.045, 0.09, 1.5, 7)
        .translate(0, 0.7, 0)
        .rotateZ(0.62)
        .rotateY((limb / 4) * Math.PI * 2 + 0.4)
        .translate(0, 1.35, 0),
    );
  }
  return merge(parts);
}

function soil(): THREE.CanvasTexture {
  const random = seeded(29);
  return paint(
    512,
    512,
    (context) => {
      context.fillStyle = "#5b4630";
      context.fillRect(0, 0, 512, 512);
      for (let clod = 0; clod < 9000; clod++) {
        const shade = random();
        context.fillStyle =
          shade > 0.72
            ? `rgba(98,104,48,${0.15 + random() * 0.4})`
            : `rgba(${shade > 0.36 ? "132,100,66" : "44,31,19"},${0.12 + random() * 0.3})`;
        context.fillRect(random() * 512, random() * 512, 1 + random() * 4, 1 + random() * 3);
      }
    },
    { repeat: [16, 12] },
  );
}

/** Orange trees in rows either side of a lane that leads to the cold store. */
export function createGrove(light: boolean): THREE.Group {
  const root = new THREE.Group();
  const random = seeded(61);
  const foliage = new THREE.MeshStandardMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.55,
  });
  const bark = new THREE.MeshStandardMaterial({ color: 0x4a382a, roughness: 0.95 });
  const skin = new THREE.MeshPhysicalMaterial({
    color: 0xf06a08,
    roughness: 0.42,
    clearcoat: 0.35,
    clearcoatRoughness: 0.35,
  });
  const shade = new THREE.MeshStandardMaterial({ color: 0x0f1a08, roughness: 1 });
  const core = new THREE.SphereGeometry(CROWN.radius * 0.84, 16, 12)
    .scale(1, 0.86, 1)
    .translate(0, CROWN.height, 0);
  const wood = trunk();

  const hero = new THREE.Group();
  hero.position.set(...HERO_TREE);
  hero.add(
    solid(leaves(light ? 1900 : 4600, 101), foliage),
    solid(fruit(58, light ? 14 : 22, 102), skin),
    solid(core, shade),
    solid(wood, bark),
  );
  root.add(hero);

  const spots: THREE.Matrix4[] = [];
  const spot = new THREE.Object3D();
  for (const z of [-7.4, -13.2, -19, 8.6, 14.6]) {
    for (let x = -118; x < -63; x += 5.1) {
      spot.position.set(x + random() * 0.8, 0, z + random() * 0.8);
      spot.rotation.y = random() * Math.PI * 2;
      spot.scale.setScalar(0.92 + random() * 0.32);
      spot.updateMatrix();
      spots.push(spot.matrix.clone());
    }
  }
  const row = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
    const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
    spots.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
    mesh.frustumCulled = false;
    root.add(mesh);
  };
  row(leaves(light ? 420 : 1100, 103), foliage);
  row(fruit(40, 7, 104), skin);
  row(core, shade);
  row(wood, bark);

  const field = solid(
    new THREE.PlaneGeometry(190, 150).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: soil(), roughness: 1 }),
    { cast: false },
  );
  field.position.set(-153, 0.035, 0);

  // Grass along the rows.
  const blades = light ? 1600 : 5200;
  const blade = new THREE.BufferGeometry();
  blade.setAttribute(
    "position",
    new THREE.Float32BufferAttribute([-0.014, 0, 0, 0.014, 0, 0, 0.03, 0.24, 0.03], 3),
  );
  blade.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  const grass = new THREE.InstancedMesh(
    blade,
    new THREE.MeshStandardMaterial({ color: 0x5d6b26, side: THREE.DoubleSide, roughness: 0.9 }),
    blades,
  );
  for (let index = 0; index < blades; index++) {
    const beside = random() > 0.5 ? -2.1 - random() ** 2 * 6 : 3.6 + random() ** 2 * 5;
    spot.position.set(-110 + random() * 50, 0.03, beside);
    spot.rotation.y = random() * 6.3;
    spot.scale.setScalar(0.5 + random());
    spot.updateMatrix();
    grass.setMatrixAt(index, spot.matrix);
  }
  grass.frustumCulled = false;

  root.add(field, grass);
  return root;
}
