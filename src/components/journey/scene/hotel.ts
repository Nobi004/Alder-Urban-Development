import * as THREE from "three";
import { box, glowTexture, halo, merge, paint, seeded, solid, type Vec3 } from "./kit";

/** Where the hero crate is put down: on the trolley behind the truck. */
export const TROLLEY: Vec3 = [-9.5, 0.47, -0.7];

const WIDTH = 46;
const FLOORS = 6;
const BAYS = 14;
const FLOOR_HEIGHT = 3.3;
const GROUND = 5;
const FACE = 13;
const LEFT = -19;

/** Lit rooms, curtains and the wash of light from below, painted once. */
function facade(): THREE.CanvasTexture {
  const random = seeded(71);
  return paint(1536, 768, (context) => {
    context.fillStyle = "#0b0907";
    context.fillRect(0, 0, 1536, 768);
    const bay = 1536 / BAYS;
    const floor = 768 / FLOORS;
    for (let column = 0; column <= BAYS; column++) {
      const wash = context.createRadialGradient(column * bay, 790, 0, column * bay, 790, 620);
      wash.addColorStop(0, "rgba(255,176,92,0.5)");
      wash.addColorStop(0.4, "rgba(214,130,58,0.17)");
      wash.addColorStop(1, "rgba(160,90,40,0)");
      context.fillStyle = wash;
      context.fillRect(column * bay - 46, 0, 92, 768);
    }
    for (let row = 0; row < FLOORS; row++) {
      for (let column = 0; column < BAYS; column++) {
        const [x, y] = [column * bay + 22, row * floor + 22];
        const [width, height] = [bay - 44, floor - 40];
        const lit = random() > 0.3;
        const glow = context.createLinearGradient(0, y, 0, y + height);
        const power = lit ? 0.5 + random() * 0.5 : 0.05;
        glow.addColorStop(0, `rgba(255,214,150,${power})`);
        glow.addColorStop(1, `rgba(226,150,78,${power * 0.75})`);
        context.fillStyle = "#050505";
        context.fillRect(x, y, width, height);
        context.fillStyle = glow;
        context.fillRect(x, y, width, height);
        if (!lit) continue;
        const drawn = 6 + random() * 14;
        context.fillStyle = "rgba(120,66,30,0.55)";
        context.fillRect(x, y, drawn, height);
        context.fillRect(x + width - drawn, y, drawn, height);
        context.fillStyle = "rgba(30,18,10,0.8)";
        context.fillRect(x + width / 2 - 1.5, y, 3, height);
      }
    }
  });
}

/** Lobby behind the ground-floor glass: columns, lamps, a reception wall. */
function lobby(): THREE.CanvasTexture {
  return paint(1536, 192, (context) => {
    const gradient = context.createLinearGradient(0, 0, 0, 192);
    gradient.addColorStop(0, "#ffdca2");
    gradient.addColorStop(0.55, "#d59a55");
    gradient.addColorStop(1, "#6b4220");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 1536, 192);
    for (let x = 0; x < 1536; x += 96) {
      context.fillStyle = "rgba(62,36,18,0.7)";
      context.fillRect(x + 30, 20, 12, 172);
      const lampGlow = context.createRadialGradient(x + 76, 46, 0, x + 76, 46, 34);
      lampGlow.addColorStop(0, "rgba(255,250,226,1)");
      lampGlow.addColorStop(1, "rgba(255,230,180,0)");
      context.fillStyle = lampGlow;
      context.fillRect(x + 42, 12, 68, 68);
      context.fillStyle = "rgba(40,22,12,0.75)";
      context.fillRect(x + 52, 142, 46, 34);
      context.fillStyle = "#0a0806";
      context.fillRect(x, 0, 5, 192);
    }
  });
}

function palm(seed: number): { wood: THREE.BufferGeometry; crown: THREE.BufferGeometry } {
  const random = seeded(seed);
  const height = 6.2 + random() * 1.4;
  const lean = (random() - 0.5) * 0.7;
  const spine = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(lean * 0.3, height * 0.5, 0),
    new THREE.Vector3(lean, height, 0),
  ]);
  const wood = new THREE.TubeGeometry(spine, 14, 0.15, 9);

  const position: number[] = [];
  for (let frond = 0; frond < 17; frond++) {
    const angle = (frond / 17) * Math.PI * 2 + random() * 0.3;
    const rise = 0.35 + random() * 0.95;
    const reach = 2.1 + random() * 0.6;
    const at = (t: number): Vec3 => [
      lean + Math.cos(angle) * reach * t,
      height + rise * t * 1.7 - 2.6 * t * t,
      Math.sin(angle) * reach * t,
    ];
    for (let step = 0; step < 30; step++) {
      const t = 0.1 + (step / 30) * 0.9;
      const [x, y, z] = at(t);
      const [nx, ny, nz] = at(t + 0.03);
      const span = 0.62 * Math.sin(Math.PI * (0.12 + t * 0.8));
      for (const side of [1, -1]) {
        position.push(
          x,
          y,
          z,
          nx,
          ny,
          nz,
          x + Math.cos(angle) * 0.3 - Math.sin(angle) * span * side,
          y - 0.26,
          z + Math.sin(angle) * 0.3 + Math.cos(angle) * span * side,
        );
      }
    }
  }
  const crown = new THREE.BufferGeometry();
  crown.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  crown.setAttribute(
    "uv",
    new THREE.Float32BufferAttribute(new Float32Array((position.length / 3) * 2), 2),
  );
  crown.computeVertexNormals();
  return { wood, crown };
}

/** The truck stops in front of it, at the origin. The entrance faces the road. */
export function createHotel(logo: HTMLImageElement | null): THREE.Group {
  const root = new THREE.Group();
  const middle = LEFT + WIDTH / 2;
  const upper = FLOORS * FLOOR_HEIGHT;

  const stone = new THREE.MeshStandardMaterial({ color: 0x5b5044, roughness: 0.8 });
  const pale = new THREE.MeshStandardMaterial({ color: 0x9a8a74, roughness: 0.65 });
  const gold = new THREE.MeshStandardMaterial({
    color: 0xd8a531,
    emissive: 0xf2b040,
    emissiveIntensity: 1.7,
  });
  const lamp = new THREE.MeshStandardMaterial({
    color: 0x111111,
    emissive: 0xffd79a,
    emissiveIntensity: 5,
  });

  const painted = (map: THREE.Texture, power: number) =>
    new THREE.MeshStandardMaterial({
      color: 0x15110d,
      emissive: 0xffffff,
      emissiveMap: map,
      emissiveIntensity: power,
      roughness: 0.35,
    });
  const rooms = new THREE.Mesh(
    new THREE.PlaneGeometry(WIDTH, upper).rotateY(Math.PI),
    painted(facade(), 1.15),
  );
  rooms.position.set(middle, GROUND + upper / 2, FACE);
  const entrance = new THREE.Mesh(
    new THREE.PlaneGeometry(WIDTH - 1, GROUND - 0.7).rotateY(Math.PI),
    painted(lobby(), 1.35),
  );
  entrance.position.set(middle, GROUND / 2, FACE + 0.5);

  const mass: THREE.BufferGeometry[] = [
    box([WIDTH, GROUND + upper + 1.2, 12], [middle, (GROUND + upper + 1.2) / 2, FACE + 6.6]),
    box([WIDTH + 1, 0.7, 2], [middle, GROUND, FACE + 0.4], 0.05),
    box([WIDTH + 0.8, 0.6, 1.6], [middle, GROUND + upper + 0.7, FACE + 0.2], 0.05),
  ];
  const bay = WIDTH / BAYS;
  for (let column = 0; column <= BAYS; column++) {
    const x = LEFT + column * bay;
    mass.push(box([0.42, upper, 0.5], [x, GROUND + upper / 2, FACE - 0.1], 0.04));
    if (column % 2 === 0) mass.push(box([0.7, GROUND, 0.7], [x, GROUND / 2, FACE - 0.2], 0.05));
  }
  const balconies: THREE.BufferGeometry[] = [];
  for (let floor = 0; floor < FLOORS; floor++) {
    const y = GROUND + floor * FLOOR_HEIGHT;
    balconies.push(box([WIDTH, 0.16, 1.1], [middle, y + 0.08, FACE - 0.5], 0.03));
    if (floor > 0) balconies.push(box([WIDTH, 0.05, 0.05], [middle, y + 0.95, FACE - 1]));
  }

  // A roof over the drive, with a lit underside.
  const porch: THREE.BufferGeometry[] = [box([15, 0.55, 8.4], [1.5, 5.05, 8.7], 0.06)];
  for (const x of [-5.2, 8.2]) porch.push(box([0.62, 4.8, 0.62], [x, 2.4, 5.4], 0.06));
  const lines = [
    box([15.1, 0.09, 0.06], [1.5, 4.86, 4.48]),
    box([0.06, 0.09, 8.5], [-6.03, 4.86, 8.7]),
    box([0.06, 0.09, 8.5], [9.03, 4.86, 8.7]),
    box([WIDTH + 0.9, 0.08, 0.06], [middle, GROUND + upper + 0.45, FACE - 0.63]),
  ];
  const lamps: THREE.BufferGeometry[] = [];
  for (const x of [-4, -1.2, 1.5, 4.2, 7]) {
    for (const z of [6.2, 9, 11.4]) lamps.push(box([0.5, 0.03, 0.5], [x, 4.76, z], 0.01));
  }
  const steps = [0, 1, 2].map((step) =>
    box(
      [13 - step * 0.8, 0.14, 3 - step * 0.8],
      [1.5, 0.07 + step * 0.14, 11.6 + step * 0.4],
      0.02,
    ),
  );

  const plaza = solid(
    new THREE.PlaneGeometry(70, 17).rotateX(-Math.PI / 2),
    new THREE.MeshPhysicalMaterial({
      color: 0x3c342b,
      roughness: 0.42,
      clearcoat: 0.5,
      clearcoatRoughness: 0.35,
      transparent: true,
      opacity: 0.88,
    }),
    { cast: false },
  );
  plaza.position.set(3, 0.017, 5);
  plaza.renderOrder = 1;

  root.add(
    rooms,
    entrance,
    solid(merge(mass), stone, { cast: false }),
    solid(merge([...balconies, ...porch, ...steps]), pale, { cast: false }),
    solid(merge(lines), gold, { cast: false }),
    solid(merge(lamps), lamp, { cast: false, receive: false }),
    plaza,
  );

  if (logo) {
    const map = paint(1080, 900, (context) => context.drawImage(logo, 0, 0, 1080, 900));
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.4, 4.5).rotateY(Math.PI),
      new THREE.MeshBasicMaterial({ map, transparent: true }),
    );
    sign.position.set(1.5, 7.7, 5.6);
    const board = solid(
      box([6.2, 4.9, 0.2], [1.5, 7.75, 5.74], 0.06),
      new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.4 }),
      { cast: false },
    );
    root.add(board, sign);
  }

  // Palms along the drive, lit from the ground.
  const wood: THREE.BufferGeometry[] = [];
  const crowns: THREE.BufferGeometry[] = [];
  const glow = glowTexture();
  [-17.5, -12.6, -8.4, 11.6, 16.4, 21.5].forEach((x, index) => {
    const tree = palm(200 + index * 7);
    wood.push(tree.wood.translate(x, 0, 7.4));
    crowns.push(tree.crown.translate(x, 0, 7.4));
    const light = halo(glow, 0xffa850, 3.4, 0.3);
    light.position.set(x, 0.5, 6.9);
    root.add(light);
  });
  const bark = new THREE.MeshStandardMaterial({
    color: 0x6b4f34,
    emissive: 0x7a4418,
    emissiveIntensity: 0.35,
    roughness: 0.95,
  });
  const frond = new THREE.MeshStandardMaterial({
    color: 0x3f5a24,
    emissive: 0x4a3c10,
    emissiveIntensity: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.7,
  });
  root.add(solid(merge(wood), bark, { cast: false }), solid(merge(crowns), frond, { cast: false }));

  // Brass trolley for the last crate.
  const [tx, ty, tz] = TROLLEY;
  const brass = new THREE.MeshStandardMaterial({ color: 0xd8a531, metalness: 1, roughness: 0.22 });
  const arch = (z: number) =>
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(tx - 0.62, ty, z),
        new THREE.Vector3(tx - 0.62, ty + 1.15, z),
        new THREE.Vector3(tx - 0.4, ty + 1.52, z),
        new THREE.Vector3(tx, ty + 1.62, z),
        new THREE.Vector3(tx + 0.4, ty + 1.52, z),
        new THREE.Vector3(tx + 0.62, ty + 1.15, z),
        new THREE.Vector3(tx + 0.62, ty, z),
      ]),
      48,
      0.022,
      10,
    );
  const trolley: THREE.BufferGeometry[] = [arch(tz - 0.66), arch(tz + 0.66)];
  for (const x of [-0.55, 0.55]) {
    for (const z of [-0.52, 0.52]) {
      trolley.push(
        new THREE.TorusGeometry(0.1, 0.03, 8, 20).translate(tx + x, 0.13, tz + z),
        box([0.05, 0.18, 0.05], [tx + x, 0.26, tz + z]),
      );
    }
  }
  trolley.push(
    new THREE.CylinderGeometry(0.02, 0.02, 1.32, 8)
      .rotateX(Math.PI / 2)
      .translate(tx, ty + 1.62, tz),
  );
  root.add(
    solid(merge(trolley), brass),
    solid(
      box([1.36, 0.1, 1.42], [tx, ty - 0.055, tz], 0.04),
      new THREE.MeshStandardMaterial({ color: 0x2a0f12, roughness: 0.9 }),
    ),
  );

  return root;
}
