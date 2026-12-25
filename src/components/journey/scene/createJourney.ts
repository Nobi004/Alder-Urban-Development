import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { driveAt, ease, HOTEL_AT, STATION_AT, toReel } from "../timeline";
import { createCargo } from "./cargo";
import { coldStock, createColdStore } from "./coldstore";
import { createGrove } from "./grove";
import { createHotel } from "./hotel";
import { disposeTree, paint, seeded } from "./kit";
import { createMoods } from "./moods";
import { createShots } from "./shots";
import { createStation } from "./station";
import { createTruck } from "./truck";
import { createWorld } from "./world";

export interface JourneyOptions {
  canvas: HTMLCanvasElement;
  /** Phones: fewer details, no bloom, a lower resolution. */
  light: boolean;
  logoUrl: string;
  /** Which side the captions are on: the picture moves the other way. */
  captions: "left" | "right";
}

export interface Journey {
  resize(width: number, height: number): void;
  /**
   * `progress`: 0 to 1 through the film. `delta`: seconds of film since the
   * last frame, 0 while paused. `elapsed`: real seconds since the last frame.
   */
  render(progress: number, delta: number, elapsed: number): void;
  dispose(): void;
}

/** Metres per second the truck keeps driving when the visitor stops. */
const CRUISE = 15;
/** Below this many frames per second the picture gets smaller, in steps. */
const SLOW = 40;
const FRAMES_MEASURED = 45;
const MIN_PIXEL_RATIO = 0.75;

/** What shiny surfaces reflect: a dark studio with a few long lights. */
function studio(renderer: THREE.WebGLRenderer): THREE.Texture {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070a);
  const strip = (
    size: [number, number],
    at: [number, number, number],
    hex: number,
    power: number,
  ) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(...size),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(hex).multiplyScalar(power),
        side: THREE.DoubleSide,
      }),
    );
    mesh.position.set(...at);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
  };
  strip([26, 1.6], [0, 11, 5], 0xffd7a0, 7);
  strip([26, 1.2], [0, 9, -8], 0xffc27a, 6);
  strip([3, 9], [16, 4, 8], 0x9db8e6, 1.6);
  strip([3, 9], [-16, 4, 9], 0xffc78a, 2);
  strip([44, 2.4], [0, 2.4, 20], 0xe0a560, 2.2);
  strip([60, 7], [0, 12, 22], 0x56698c, 0.5);
  strip([44, 2.4], [0, 0.6, -20], 0xd99a52, 1.1);
  const generator = new THREE.PMREMGenerator(renderer);
  const { texture } = generator.fromScene(scene, 0.03);
  generator.dispose();
  disposeTree(scene);
  return texture;
}

/** A soft cone of misty light in front of one headlamp. */
function beam(): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const length = 17;
  const geometry = new THREE.ConeGeometry(1.9, length, 48, 1, true)
    .translate(0, -length / 2, 0)
    .rotateZ(Math.PI / 2 - 0.03);
  return new THREE.Mesh(
    geometry,
    new THREE.ShaderMaterial({
      uniforms: { power: { value: 0 }, tone: { value: new THREE.Color(0xffd08a) } },
      vertexShader: `
        varying float vAlong;
        varying vec3 vNormalView;
        varying vec3 vToCamera;
        void main() {
          vec4 at = modelViewMatrix * vec4(position, 1.0);
          vAlong = 1.0 - uv.y;
          vNormalView = normalize(normalMatrix * normal);
          vToCamera = -at.xyz;
          gl_Position = projectionMatrix * at;
        }`,
      // Faded where the cone turns away, so its outline is never visible, and
      // close to the lens, where it would fill the picture.
      fragmentShader: `
        uniform float power;
        uniform vec3 tone;
        varying float vAlong;
        varying vec3 vNormalView;
        varying vec3 vToCamera;
        void main() {
          float facing = abs(dot(normalize(vNormalView), normalize(vToCamera)));
          float fade = pow(clamp(1.0 - vAlong, 0.0, 1.0), 2.6) * smoothstep(0.0, 0.03, vAlong);
          float near = smoothstep(1.5, 7.0, length(vToCamera));
          gl_FragColor = vec4(tone * power * pow(facing, 2.2) * fade * near, 1.0);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  );
}

/** Dust repeats every so many metres, so it can fill any place in the film. */
const DUST_TILE = 11;

/** Pollen in the grove, dust in the dock light, mist on the road. */
function motes(count: number): THREE.Points {
  const random = seeded(9);
  const positions = new Float32Array(count * 3);
  for (let index = 0; index < count; index++) {
    positions[index * 3] = (random() - 0.5) * DUST_TILE * 4;
    positions[index * 3 + 1] = random() * 6;
    positions[index * 3 + 2] = -7 + random() * 16;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const map = paint(32, 32, (context) => {
    const gradient = context.createRadialGradient(16, 16, 0, 16, 16, 16);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 32, 32);
  });
  const points = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      map,
      color: 0xffd9a0,
      size: 0.035,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  points.frustumCulled = false;
  return points;
}

/** Upside-down copies that share all geometry and follow their originals. */
function reflectionOf(sources: THREE.Object3D[]) {
  const root = new THREE.Group();
  root.scale.y = -1;
  const pairs: { from: THREE.Object3D; to: THREE.Object3D }[] = [];
  for (const source of sources) {
    const copy = source.clone();
    root.add(copy);
    const originals: THREE.Object3D[] = [];
    source.traverse((object) => originals.push(object));
    let index = 0;
    copy.traverse((object) => {
      object.castShadow = object.receiveShadow = false;
      pairs.push({ from: originals[index++], to: object });
    });
  }
  return {
    root,
    update() {
      for (const { from, to } of pairs) {
        to.visible = from.visible && !from.userData.unmirrored;
        to.position.copy(from.position);
        to.quaternion.copy(from.quaternion);
      }
    },
  };
}

/** Lets the browser handle scrolling and taps before the next piece of work. */
function breathe(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve));
}

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    // The film also works without the logo.
    image.onerror = () => resolve(null);
    image.src = url;
  });
}

/** Builds the whole film. Throws when the browser has no WebGL. */
export async function createJourney({
  canvas,
  light,
  logoUrl,
  captions,
}: JourneyOptions): Promise<Journey> {
  const logo = await loadImage(logoUrl);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: light,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, light ? 1.5 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;

  await breathe();

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0d0e12, 0.0085);
  scene.environment = studio(renderer);
  scene.environmentIntensity = 0.75;
  await breathe();

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 800);
  const frame = createShots();

  // Short breaks, so the page stays responsive while the scene is built.
  const world = createWorld();
  await breathe();
  const truck = createTruck(logo);
  await breathe();
  const cargo = createCargo(light ? 12 : 22);
  await breathe();
  const grove = createGrove(light);
  await breathe();
  const coldStore = createColdStore(light);
  coldStore.root.add(cargo.stock(coldStock()));
  await breathe();
  const station = createStation(logo);
  await breathe();
  const hotel = createHotel(logo);
  await breathe();
  // Turns with the truck: its lamps, their beams and its shadow.
  const rig = new THREE.Group();
  rig.add(world.shade);
  scene.add(
    world.sky,
    world.root,
    truck.root,
    rig,
    cargo.root,
    grove,
    coldStore.root,
    station.root,
    hotel,
  );

  // The wet road's reflection: the same scene, upside down below the ground.
  const mirror = reflectionOf([truck.root, station.root, ...world.reflected]);
  scene.add(mirror.root);

  // --- Lights ---------------------------------------------------------------
  // Colours, strengths and places come from the moods.
  const ambient = new THREE.HemisphereLight();
  const sun = new THREE.DirectionalLight();
  scene.add(ambient, sun);

  const key = new THREE.SpotLight(0xffffff, 0, 30, 0.72, 0.7, 1.6);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(light ? 1024 : 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.025;
  key.shadow.radius = 5;
  scene.add(key, key.target);

  const rim = new THREE.SpotLight(0xffffff, 0, 26, 0.8, 0.9, 1.6);
  scene.add(rim, rim.target);
  const setMood = createMoods(scene, { ambient, sun, key, rim });

  const inside = new THREE.PointLight(0xffd6a0, 0, 9, 1.5);
  inside.position.set(-3.6, 3.7, 0);
  scene.add(inside);

  const head = new THREE.SpotLight(0xffe3b4, 0, 70, 0.46, 1, 0.5);
  head.position.set(5.5, 1.05, 0);
  head.target.position.set(22, -0.6, 0);
  rig.add(head, head.target);

  const beams = [0.96, -0.96].map((z) => {
    const mesh = beam();
    mesh.position.set(5.45, 0.98, z);
    rig.add(mesh);
    return mesh;
  });

  const dust = motes(light ? 180 : 520);
  scene.add(dust);

  // --- Picture --------------------------------------------------------------
  let composer: EffectComposer | undefined;
  let bloom: UnrealBloomPass | undefined;
  if (!light) {
    composer = new EffectComposer(
      renderer,
      new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }),
    );
    bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.34, 0.6, 1);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }

  // Shaders are compiled for the target they draw to, off the main thread
  // where the browser can.
  renderer.setRenderTarget(composer?.renderTarget1 ?? null);
  await renderer.compileAsync(scene, camera);
  renderer.setRenderTarget(null);

  let seconds = 0;
  let cruised = 0;
  // Starts below zero: the first second is still settling.
  let measured = -60;
  let spent = 0;

  const setQuality = (ratio: number) => {
    renderer.setPixelRatio(ratio);
    composer?.setPixelRatio(ratio);
  };
  const watchSpeed = (delta: number) => {
    // Long gaps are a hidden tab or a pause, not a slow computer.
    if (delta <= 0 || delta > 0.4) return;
    if (++measured <= 0) return;
    spent += delta;
    if (measured < FRAMES_MEASURED) return;
    const ratio = renderer.getPixelRatio();
    if (measured / spent < SLOW && ratio > MIN_PIXEL_RATIO) {
      setQuality(Math.max(MIN_PIXEL_RATIO, ratio * 0.8));
    }
    measured = spent = 0;
  };

  return {
    resize(width, height) {
      camera.aspect = width / height;
      const wide = width > height;
      const side = captions === "left" ? -1 : 1;
      camera.setViewOffset(
        width,
        height,
        wide ? side * width * 0.085 : 0,
        height * (wide ? 0.03 : 0.09),
        width,
        height,
      );
      renderer.setSize(width, height, false);
      composer?.setSize(width, height);
      setQuality(renderer.getPixelRatio());
    },

    render(progress, delta, elapsed) {
      watchSpeed(elapsed);
      seconds += delta;
      const reel = toReel(progress);
      const drive = driveAt(reel);
      const { doors, lights } = drive;
      cruised += delta * CRUISE * drive.cruise;
      const distance = drive.distance + cruised;

      cargo.update(reel);
      // The crates do not turn with the truck, so they hide while it is shut.
      cargo.root.visible = doors > 0.001;
      frame(camera, reel, seconds, cargo.hero);

      const day = setMood(reel, cargo.hero);
      world.sky.position.copy(camera.position);
      world.update({
        distance,
        dockX: -drive.distance,
        aside: drive.aside,
        night: drive.night,
        day,
        reel,
      });
      truck.root.rotation.y = rig.rotation.y = drive.heading;
      truck.root.visible = reel > -0.2;
      // Not the whole rig: hiding a lamp changes the number of lights, and then
      // every shader in view has to be built again.
      world.shade.visible = truck.root.visible;
      for (const mesh of beams) mesh.visible = lights > 0;
      truck.update({ doors, lights, distance, camera: camera.position });

      grove.visible = reel < -0.17;
      coldStore.root.visible = reel < 0.03;
      if (coldStore.root.visible) coldStore.update(cargo.hero.x, seconds);
      station.root.visible = reel > 0.88 && reel < 1.42;
      station.root.position.set(STATION_AT - drive.distance, 0, 11 - drive.aside);
      station.update(ease(reel, 1.16, 1.245), seconds);
      hotel.visible = reel > 1.22;
      hotel.position.set(HOTEL_AT - drive.distance, 0, 13 - drive.aside);
      mirror.update();

      inside.intensity = 5 * doors;
      head.intensity = 7 * lights;
      for (const mesh of beams) mesh.material.uniforms.power.value = 0.3 * lights;
      dust.position.y = Math.sin(seconds * 0.16) * 0.25;
      dust.position.x =
        Math.round(camera.position.x / DUST_TILE) * DUST_TILE - ((distance * 0.6) % DUST_TILE);

      if (composer) composer.render(delta);
      else renderer.render(scene, camera);
    },

    dispose() {
      scene.environment?.dispose();
      disposeTree(scene);
      bloom?.dispose();
      composer?.dispose();
      renderer.dispose();
    },
  };
}
