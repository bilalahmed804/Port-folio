/**
 * The 3D cutaway in the hero: a small city (interface) above a server room and a database vault.
 * Loaded on demand, so three.js stays out of the first download.
 */
import {
  ACESFilmicToneMapping, AdditiveBlending, BoxGeometry, BufferGeometry, CanvasTexture, Color, CylinderGeometry,
  DirectionalLight, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, Group, HemisphereLight, IcosahedronGeometry,
  InstancedMesh, LinearSRGBColorSpace, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFShadowMap,
  PerspectiveCamera, Plane, PlaneGeometry, Points, PointsMaterial, Quaternion, Raycaster, RepeatWrapping, RingGeometry,
  Scene, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Texture, Vector2, Vector3, WebGLRenderer,
  type Material, type MeshStandardMaterialParameters,
} from "three";
import { seededRandom } from "@/lib/random";
import { LAST_CORNER, type Point, type Ride, type Signal } from "@/lib/ride-simulation";

export interface CityScene {
  setRide(ride: Ride): void;
  pulse(signal: Signal): void;
  /** Turn the city by a horizontal drag, in pixels. */
  turn(pixels: number): void;
  /** The street corner under a point of the canvas, or null outside the city. */
  cornerAt(x: number, y: number): Point | null;
  /** Draw one frame. Returns where the two map pins are on the canvas. */
  render(frame: { dt: number; position: Point; heading: number }): { pickup: ScreenPoint; dropoff: ScreenPoint };
  dispose(): void;
}
type ScreenPoint = [number, number];
type Vec3 = [number, number, number];
type Placement = [x: number, y: number, z: number, scale?: number | Vec3, turn?: number];

interface Options {
  displayFont: string;
  bodyFont: string;
  /** Hold the camera still for visitors who prefer reduced motion. */
  still: boolean;
}

// Sizes, in scene units. The city is 6 x 6 blocks, and street corners are BLOCK apart.
const BLOCK = 10;
const HALF = (BLOCK * LAST_CORNER) / 2;
const SLAB_WIDTH = 66;
const SLAB = 3.6;
const SERVER_TOP = -SLAB - 7;
const DATABASE_TOP = SERVER_TOP - SLAB - 6.6;
const SERVER_MIDDLE = -SLAB - 3.5;
const DATABASE_MIDDLE = SERVER_TOP - SLAB - 3;
const PITCH = 0.43;

const INK = "#10263a";
const CREAM = "#fff3e2";
const CORAL = "#ff6a3d";
const HOT = "#ff5a2c";
const WALLS = ["#d9b083", "#c67f52", "#e8cfae", "#b85f3c", "#4f86a6", "#356a8a", "#dc9a63", "#efe0c8", "#7fa9bf"];
const PARKS = new Set(["4,3", "1,4", "5,5"]);

const UP = new Vector3(0, 1, 0);

const toWorld = ([i, j]: Point): [number, number] => [i * BLOCK - HALF, j * BLOCK - HALF];
/** Light and glow colours are given in linear light, not as display colours. */
const light = (hex: number) => new Color().setHex(hex, LinearSRGBColorSpace);

function paint(width: number, height: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context) draw(context, width, height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export async function createCityScene(canvas: HTMLCanvasElement, options: Options): Promise<CityScene> {
  const { displayFont, bodyFont, still } = options;
  await Promise.allSettled([
    document.fonts.load(`700 64px ${displayFont}`),
    document.fonts.load(`500 40px ${bodyFont}`),
  ]);

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const camera = new PerspectiveCamera(26, 1, 10, 900);
  const random = seededRandom(90210);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(random() * list.length)];

  const solid = (parameters: MeshStandardMaterialParameters) =>
    new MeshStandardMaterial({ roughness: 0.85, ...parameters });
  const place = (geometry: BufferGeometry, material: Material | Material[], [x, y, z]: Vec3, shadows = true) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = shadows;
    scene.add(mesh);
    return mesh;
  };

  const matrix = new Matrix4();
  const quaternion = new Quaternion();
  const vector = new Vector3();
  const size = new Vector3();
  const setInstance = (mesh: InstancedMesh, index: number, [x, y, z, scale = 1, turn = 0]: Placement) => {
    if (typeof scale === "number") size.setScalar(scale);
    else size.set(...scale);
    mesh.setMatrixAt(index, matrix.compose(vector.set(x, y, z), quaternion.setFromAxisAngle(UP, turn), size));
  };
  const repeat = (
    geometry: BufferGeometry, material: Material, placements: Placement[], colors?: string[], shadows = true,
  ) => {
    const mesh = new InstancedMesh(geometry, material, placements.length);
    placements.forEach((placement, i) => {
      setInstance(mesh, i, placement);
      if (colors) mesh.setColorAt(i, new Color(pick(colors)));
    });
    mesh.castShadow = mesh.receiveShadow = shadows;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };

  addLights(scene);

  /* ---------- buildings: one merged mesh, with windows from a repeating facade texture ---------- */
  const trees: Vec3[] = [];
  const treeSizes: number[] = [];
  const addTree = (x: number, z: number, scale: number) => {
    trees.push([x, 0.3, z]);
    treeSizes.push(scale);
  };
  const city = createBoxBuilder(random);
  for (let i = 0; i < LAST_CORNER; i++) {
    for (let j = 0; j < LAST_CORNER; j++) {
      const x = i * BLOCK - 25;
      const z = j * BLOCK - 25;
      const back = 1 - (i + j) / 10; // towers at the back, houses at the front
      const isPark = PARKS.has(`${i},${j}`);
      city.box([x, 0, z], [7.4, 0.3, 7.4], isPark ? "#6fae63" : "#c9b49a", false);

      if (isPark) {
        const hasPond = i !== 5;
        if (hasPond) {
          const water = solid({ color: "#4fb3d9", roughness: 0.15 });
          place(new CylinderGeometry(1.9, 1.9, 0.06, 28), water, [x + 0.8, 0.34, z - 0.6]).scale.x = 1.25;
        }
        for (let k = 0; k < 15; k++) {
          const u = random() * 6.4 - 3.2;
          const v = random() * 6.4 - 3.2;
          if (!hasPond || Math.hypot(u - 0.8, v + 0.6) > 2.6) addTree(x + u, z + v, 0.55 + random() * 0.55);
        }
        continue;
      }

      const addRoof = (cx: number, cz: number, width: number, y: number) => {
        if (random() > 0.75) return;
        const [dx, dz] = [(random() - 0.5) * width * 0.4, (random() - 0.5) * width * 0.4];
        city.box([cx + dx, y, cz + dz], [width * 0.3, 0.5 + random() * 0.5, width * 0.24], "#cfc3b4", false);
      };

      if (back > 0.38 && random() < 0.55) {
        const height = 7 + back * 11 + random() * 3;
        const wall = pick(WALLS);
        const width = 5.6;
        city.box([x, 0.3, z], [width + 0.8, 1.8, width + 0.8], "#f0dfc8");
        city.box([x, 2.1, z], [width, height * 0.66, width], wall);
        city.box([x, 2.1 + height * 0.66, z], [width * 0.72, height * 0.34, width * 0.72], wall);
        addRoof(x, z, width * 0.7, 2.1 + height);
        if (random() < 0.6) city.box([x, 2.1 + height, z], [0.14, 3.4, 0.14], "#f4ead9", false);
        continue;
      }
      for (const [u, v] of [[-1.75, -1.75], [1.75, -1.75], [-1.75, 1.75], [1.75, 1.75]]) {
        if (random() < 0.1) {
          addTree(x + u, z + v, 0.9);
          addTree(x + u + 0.9, z + v - 0.7, 0.7);
          continue;
        }
        const height = 1.8 + random() * (2 + back * 8.5);
        const width = 2.7 + random() * 0.45;
        const depth = 2.7 + random() * 0.45;
        city.box([x + u, 0.3, z + v], [width, height, depth], pick(WALLS));
        addRoof(x + u, z + v, width, 0.3 + height);
      }
    }
  }
  const facade = paintFacade((g, x, y) => {
    g.fillStyle = "#fff";
    g.fillRect(x - 15, y - 14, 64, 64);
    g.fillStyle = "#4c6577";
    g.fillRect(x, y, 34, 36);
  });
  const litWindows = paintFacade((g, x, y) => {
    g.fillStyle = "#000";
    g.fillRect(x - 15, y - 14, 64, 64);
    if (random() > 0.46) return;
    g.globalAlpha = 0.45 + random() * 0.55;
    g.fillStyle = pick(["#ffc873", "#ffb04d", "#ffe0a8", "#ffd08a"]);
    g.fillRect(x, y, 34, 36);
    g.globalAlpha = 1;
  });
  place(
    city.geometry(),
    solid({ vertexColors: true, map: facade, emissiveMap: litWindows, emissive: 0xffffff, emissiveIntensity: 1.5 }),
    [0, 0, 0],
  );

  repeat(
    new IcosahedronGeometry(1, 1), solid({ flatShading: true }),
    trees.map(([x, y, z], i): Placement => [x, y + treeSizes[i] * 1.25, z, treeSizes[i]]),
    ["#4e9a57", "#6db35c", "#3f8553", "#8bbf5a"],
  );
  repeat(
    new CylinderGeometry(0.12, 0.16, 1, 6), solid({ color: "#7a5238" }),
    trees.map(([x, y, z]): Placement => [x, y + 0.4, z]),
  );

  const laneMarks: Placement[] = [];
  for (let road = 0; road <= LAST_CORNER; road++) {
    for (let along = -31; along <= 31; along += 2) {
      const fromCorner = Math.abs((((along + HALF) % BLOCK) + BLOCK) % BLOCK - BLOCK / 2);
      if (fromCorner > 3.2) continue;
      const across = road * BLOCK - HALF;
      laneMarks.push([across, 0.03, along, [0.14, 1, 1.05]], [along, 0.03, across, [1.05, 1, 0.14]]);
    }
  }
  repeat(new BoxGeometry(1, 0.02, 1), new MeshBasicMaterial({ color: "#e8dccb" }), laneMarks, undefined, false);

  /* ---------- slabs, with their names on the front edges ---------- */
  const edge = (background: string, ink: string, title: string, text: string) =>
    new MeshStandardMaterial({
      roughness: 0.8,
      map: paint(2200, 120, (g, w, h) => {
        g.fillStyle = background;
        g.fillRect(0, 0, w, h);
        g.fillStyle = ink;
        g.textBaseline = "middle";
        g.font = `700 82px ${displayFont}`;
        g.fillText(title, 56, h / 2 + 5);
        const x = 56 + g.measureText(title).width + 44;
        g.font = `500 58px ${bodyFont}`;
        g.globalAlpha = 0.82;
        g.fillText(text, x, h / 2 + 5);
      }),
    });
  const addSlab = (top: number, background: string, ink: string, surface: Material, front: [string, string], side: string) => {
    const plain = solid({ color: background });
    const faces = [edge(background, ink, side, ""), plain, surface, plain, edge(background, ink, ...front), plain];
    place(new BoxGeometry(SLAB_WIDTH, SLAB, SLAB_WIDTH), faces, [0, top - SLAB / 2, 0]);
  };
  const gridFloor = new MeshStandardMaterial({
    roughness: 0.6,
    map: paint(512, 512, (g, w) => {
      g.fillStyle = "#1c3a52";
      g.fillRect(0, 0, w, w);
      g.strokeStyle = "#7fc4e8";
      g.globalAlpha = 0.35;
      for (let i = 0; i <= w; i += 32) {
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i, w);
        g.moveTo(0, i);
        g.lineTo(w, i);
        g.stroke();
      }
    }),
  });
  addSlab(0, CREAM, INK, solid({ color: "#39495a" }), ["Interface", "React Native, React, Next.js"], "Web and mobile");
  addSlab(SERVER_TOP, CORAL, "#1d0f08", gridFloor, ["Server", "Node.js, Express.js, Socket.IO"], "APIs and real time");
  addSlab(DATABASE_TOP, "#143650", "#f7f3ec", gridFloor, ["Database", "MongoDB"], "Users, rides, earnings");

  const backWall = new MeshBasicMaterial({
    map: paint(256, 128, (g, w, h) => {
      const shade = g.createLinearGradient(0, 0, 0, h);
      shade.addColorStop(0, "#0c2133");
      shade.addColorStop(1, "#1f4a68");
      g.fillStyle = shade;
      g.fillRect(0, 0, w, h);
    }),
  });
  for (const [y, height] of [[-SLAB - 3.5, 7], [SERVER_TOP - SLAB - 3.3, 6.6]]) {
    const wall = new PlaneGeometry(SLAB_WIDTH - 1, height);
    place(wall, backWall, [0, y, -SLAB_WIDTH / 2 + 0.6], false);
    place(wall, backWall, [-SLAB_WIDTH / 2 + 0.6, y, 0], false).rotation.y = Math.PI / 2;
  }
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1]]) {
    place(new BoxGeometry(1.3, 20, 1.3), solid({ color: CREAM }), [x * 32, -SLAB - 8.6, z * 32]);
  }

  /* ---------- server racks and database drums ---------- */
  const paintRack = (lightsOnly: boolean) =>
    paint(160, 256, (g, w, h) => {
      g.fillStyle = lightsOnly ? "#000" : "#17334a";
      g.fillRect(0, 0, w, h);
      for (let y = 12; y < h - 14; y += 22) {
        if (!lightsOnly) {
          g.fillStyle = "#0c1f30";
          g.fillRect(12, y, w - 24, 16);
        }
        for (let x = 0; x < 6; x++) {
          if (random() > 0.72) continue;
          g.fillStyle = pick(["#7ff0d0", "#7fd4ff", "#ffc873", "#7fd4ff", "#ff7a4d"]);
          g.fillRect(20 + x * 12, y + 5, 7, 7);
        }
        if (random() < 0.6) {
          g.fillStyle = "#7fd4ff";
          g.fillRect(104, y + 6, 34 * random() + 6, 5);
        }
      }
    });
  const racks: Placement[] = [];
  for (let x = -27; x <= 28; x += 6.1) for (let z = -26; z <= 28; z += 8.6) racks.push([x, SERVER_TOP + 2.75, z]);
  repeat(
    new BoxGeometry(3.7, 5.5, 4.6),
    solid({ map: paintRack(false), emissiveMap: paintRack(true), emissive: 0xffffff, emissiveIntensity: 1.5 }),
    racks,
  );

  const drumHeight = (layer: number) => DATABASE_TOP + 0.85 + layer * 1.75;
  const drums: Placement[] = [];
  for (let x = -26; x <= 28; x += 10.4) {
    for (let z = -26; z <= 28; z += 10.4) for (let k = 0; k < 3; k++) drums.push([x, drumHeight(k), z]);
  }
  const drumColor = new Color("#9fdcf7");
  const writtenColor = new Color("#ff8a5c");
  repeat(
    new CylinderGeometry(3.4, 3.4, 1.4, 36),
    solid({ color: drumColor, emissive: "#1c6f9e", emissiveIntensity: 0.55, roughness: 0.35 }),
    drums,
  );
  // The drum at the front lights up each time a ride is saved.
  const activeDrum = solid({ color: drumColor, emissive: HOT, emissiveIntensity: 0, roughness: 0.35 });
  for (let k = 0; k < 3; k++) place(new CylinderGeometry(3.46, 3.46, 1.44, 36), activeDrum, [15.6, drumHeight(k), 26]);

  /* ---------- glows, street lamps and traffic ---------- */
  const glowTexture = paint(128, 128, (g) => {
    const fade = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    fade.addColorStop(0, "rgba(255,255,255,1)");
    fade.addColorStop(0.25, "rgba(255,255,255,.55)");
    fade.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = fade;
    g.fillRect(0, 0, 128, 128);
  });
  const addGlow = (color: number, scale: number, opacity = 1) => {
    const sprite = new Sprite(
      new SpriteMaterial({
        map: glowTexture, color: light(color), blending: AdditiveBlending, depthWrite: false, transparent: true, opacity,
      }),
    );
    sprite.scale.set(scale, scale, 1);
    scene.add(sprite);
    return sprite;
  };
  const addPoints = (positions: number[], colors: number[], pointSize: number) => {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
    geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
    const material = new PointsMaterial({
      size: pointSize, map: glowTexture, vertexColors: true, blending: AdditiveBlending, depthWrite: false, transparent: true,
    });
    const points = new Points(geometry, material);
    points.frustumCulled = false;
    scene.add(points);
    return points;
  };
  const lamps: number[] = [];
  for (let road = 0; road <= LAST_CORNER; road++) {
    for (let k = 0; k < LAST_CORNER; k++) {
      const across = road * BLOCK - HALF + 1.35;
      const along = k * BLOCK - 25;
      lamps.push(across, 1.5, along, along, 1.5, across);
    }
  }
  addPoints(lamps, lamps.map((_, i) => [1, 0.66, 0.3][i % 3]), 3.4);

  const roadEnd = 32.6;
  const cars = Array.from({ length: 30 }, (_, i) => ({
    northSouth: i % 2 === 1,
    road: Math.floor(random() * 7) * BLOCK - HALF,
    along: random() * 64 - 32,
    speed: (random() < 0.5 ? -1 : 1) * (3 + random() * 3),
  }));
  const parked = cars.map((): Placement => [0, 0, 0]);
  const carBodies = repeat(
    new BoxGeometry(1.7, 0.55, 0.85), solid({ roughness: 0.4 }), parked, ["#f7f3ec", "#7fc4e8", "#ffd08a", "#c9d6de", "#e8a07c"],
  );
  const carCabins = repeat(new BoxGeometry(0.9, 0.42, 0.74), solid({ color: "#1b3044", roughness: 0.2 }), parked);
  carBodies.instanceMatrix.setUsage(DynamicDrawUsage);
  carCabins.instanceMatrix.setUsage(DynamicDrawUsage);
  const carLights = addPoints(
    new Array<number>(cars.length * 6).fill(0), cars.flatMap(() => [1, 0.9, 0.7, 1, 0.12, 0.06]), 1.7,
  );
  const moveTraffic = (dt: number) => {
    const lights = carLights.geometry.getAttribute("position");
    cars.forEach((car, i) => {
      car.along += car.speed * dt;
      if (Math.abs(car.along) > roadEnd) car.along = -Math.sign(car.along) * roadEnd;
      const direction = Math.sign(car.speed);
      const scale = Math.min(1, (roadEnd - Math.abs(car.along)) / 1.5); // shrink away at the edge of the city
      const lane = (car.northSouth ? 0.68 : -0.68) * direction;
      const x = car.northSouth ? car.road - lane : car.along;
      const z = car.northSouth ? car.along : car.road - lane;
      const turn = car.northSouth ? (-direction * Math.PI) / 2 : direction > 0 ? 0 : Math.PI;
      setInstance(carBodies, i, [x, 0.42, z, scale, turn]);
      setInstance(carCabins, i, [x, 0.85, z, scale, turn]);
      const dx = car.northSouth ? 0 : direction * 0.95;
      const dz = car.northSouth ? direction * 0.95 : 0;
      lights.setXYZ(i * 2, x + dx, 0.5, z + dz);
      lights.setXYZ(i * 2 + 1, x - dx, 0.5, z - dz);
    });
    carBodies.instanceMatrix.needsUpdate = carCabins.instanceMatrix.needsUpdate = lights.needsUpdate = true;
  };

  /* ---------- the ride: car, pins and route ---------- */
  const rideCar = new Group();
  for (const [dimensions, x, y, color] of [
    [[2.7, 0.85, 1.35], 0, 0.62, HOT],
    [[1.35, 0.65, 1.15], -0.1, 1.3, INK],
  ] as [Vec3, number, number, string][]) {
    const part = new Mesh(
      new BoxGeometry(...dimensions), solid({ color, roughness: 0.3, emissive: color, emissiveIntensity: 0.35 }),
    );
    part.position.set(x, y, 0);
    rideCar.add(part);
  }
  scene.add(rideCar);
  const rideGlow = addGlow(0xff8a4d, 9, 0.75);

  const addPin = (color: string) => {
    const group = new Group();
    const material = new MeshBasicMaterial({ color });
    const ringMaterial = new MeshBasicMaterial({ color, side: DoubleSide, transparent: true });
    const stem = new Mesh(new CylinderGeometry(0.16, 0.16, 8, 8), material);
    const head = new Mesh(new SphereGeometry(1.15, 24, 16), material);
    const ring = new Mesh(new RingGeometry(1.3, 1.75, 40), ringMaterial);
    stem.position.y = 4;
    head.position.y = 8.6;
    ring.position.y = 0.2;
    ring.rotation.x = -Math.PI / 2;
    group.add(stem, head, ring);
    scene.add(group);
    return { group, ring, ringMaterial };
  };
  const pickupPin = addPin("#ffffff");
  const dropoffPin = addPin(HOT);

  const flow = paint(64, 16, (g) => {
    g.fillStyle = "#fff";
    g.fillRect(0, 0, 64, 16);
    g.clearRect(40, 0, 24, 16);
    g.fillStyle = "rgba(255,255,255,.45)";
    g.fillRect(40, 0, 24, 16);
  });
  flow.wrapS = flow.wrapT = RepeatWrapping;
  const addRoute = (color: string) => {
    // Drawn twice: solid on the street, and faint through the buildings in front of it.
    const layers = [1, 0.3].map((opacity, i) => {
      const material = new MeshBasicMaterial({ color, map: flow, transparent: true, opacity, depthTest: i === 0, side: DoubleSide });
      const mesh = new Mesh(new BufferGeometry(), material);
      mesh.renderOrder = 4 + i;
      mesh.frustumCulled = false;
      scene.add(mesh);
      return mesh;
    });
    return (path: Point[]) => {
      const geometry = ribbon(path);
      layers[0].geometry.dispose();
      layers.forEach((mesh) => (mesh.geometry = geometry));
    };
  };
  const drawApproach = addRoute("#dff3ff");
  const drawTrip = addRoute(HOT);

  /* ---------- conduits between the layers ---------- */
  const conduitMaterial = new MeshBasicMaterial({ color: "#ffd9a8" });
  const [downX, upX, conduitZ] = [22.5, 27, 33.9];
  for (const x of [downX, upX]) {
    const depth = -DATABASE_MIDDLE;
    place(new CylinderGeometry(0.34, 0.34, depth + 0.6, 12), conduitMaterial, [x, -depth / 2, conduitZ], false);
    for (const y of [0, SERVER_MIDDLE, DATABASE_MIDDLE]) {
      place(new SphereGeometry(0.85, 16, 12), conduitMaterial, [x, y, conduitZ], false);
    }
  }
  const legs: Record<Signal, { x: number; from: number; to: number; color: number }> = {
    request: { x: downX, from: 0, to: SERVER_MIDDLE, color: 0xff7a3c },
    save: { x: downX, from: SERVER_MIDDLE, to: DATABASE_MIDDLE, color: 0xff7a3c },
    read: { x: upX, from: DATABASE_MIDDLE, to: SERVER_MIDDLE, color: 0xff7a3c },
    emit: { x: upX, from: SERVER_MIDDLE, to: 0, color: 0x5cc8ff },
  };
  let pulses: { sprite: Sprite; signal: Signal; progress: number }[] = [];
  let writeHeat = 0;

  /* ---------- camera ---------- */
  const target = new Vector3(0, -8.4, 0);
  const point = new Vector3();
  let angle = 0.6;
  let wantedAngle = 0.6;
  let cameraDistance = 200;
  const resize = () => {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    const spread = Math.tan((13 * Math.PI) / 180);
    cameraDistance = Math.max(40.5 / spread, 50 / (spread * camera.aspect)) + 26;
    camera.updateProjectionMatrix();
  };
  resize();
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);

  const toScreen = (x: number, y: number, z: number): ScreenPoint => {
    point.set(x, y, z).project(camera);
    return [((point.x + 1) / 2) * canvas.clientWidth, ((1 - point.y) / 2) * canvas.clientHeight];
  };
  const raycaster = new Raycaster();
  const ground = new Plane(UP, 0);

  let elapsed = 0;
  let isFirstFrame = true;

  return {
    setRide(ride) {
      drawApproach(ride.toPickup);
      drawTrip(ride.trip);
      const [px, pz] = toWorld(ride.pickup);
      const [dx, dz] = toWorld(ride.dropoff);
      pickupPin.group.position.set(px, 0, pz);
      dropoffPin.group.position.set(dx, 0, dz);
    },

    pulse(signal) {
      pulses.push({ sprite: addGlow(legs[signal].color, 5.5), signal, progress: 0 });
    },

    turn(pixels) {
      wantedAngle = Math.max(0.12, Math.min(1.3, wantedAngle - pixels * 0.005));
    },

    cornerAt(x, y) {
      const pointer = new Vector2((x / canvas.clientWidth) * 2 - 1, 1 - (y / canvas.clientHeight) * 2);
      raycaster.setFromCamera(pointer, camera);
      if (!raycaster.ray.intersectPlane(ground, point)) return null;
      if (Math.abs(point.x) > 34 || Math.abs(point.z) > 34) return null;
      const corner = (value: number) => Math.max(0, Math.min(LAST_CORNER, Math.round((value + HALF) / BLOCK)));
      return [corner(point.x), corner(point.z)];
    },

    render({ dt, position, heading }) {
      elapsed += dt;
      const sway = still ? 0 : Math.sin(elapsed * 0.22) * 0.07;
      angle += (wantedAngle + sway - angle) * (isFirstFrame ? 1 : Math.min(1, dt * 5));
      camera.position
        .set(Math.sin(angle) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(angle) * Math.cos(PITCH))
        .multiplyScalar(cameraDistance)
        .add(target);
      camera.lookAt(target);
      camera.updateMatrixWorld();

      moveTraffic(dt);
      flow.offset.x -= dt * 1.1;

      const [x, z] = toWorld(position);
      rideCar.position.set(x, 0, z);
      rideCar.rotation.y = heading;
      rideGlow.position.set(x, 1.4, z);

      const ripple = 1 + ((elapsed * 0.9) % 1) * 1.1;
      for (const pin of [pickupPin, dropoffPin]) {
        pin.ring.scale.set(ripple, ripple, 1);
        pin.ringMaterial.opacity = 1.6 - ripple * 0.72;
      }

      pulses = pulses.filter((pulse) => {
        pulse.progress += dt / 0.75;
        const leg = legs[pulse.signal];
        if (pulse.progress < 1) {
          pulse.sprite.position.set(leg.x, leg.from + (leg.to - leg.from) * pulse.progress, 34.6);
          return true;
        }
        scene.remove(pulse.sprite);
        pulse.sprite.material.dispose();
        if (pulse.signal === "save") writeHeat = 1;
        return false;
      });
      writeHeat = Math.max(0, writeHeat - dt * 0.7);
      activeDrum.emissiveIntensity = writeHeat * 2.2;
      activeDrum.color.copy(writeHeat > 0.02 ? writtenColor : drumColor);

      renderer.render(scene, camera);
      if (isFirstFrame) {
        // Only cars move, so the shadows are drawn once.
        isFirstFrame = false;
        renderer.shadowMap.autoUpdate = false;
      }
      const [pickup, dropoff] = [pickupPin.group.position, dropoffPin.group.position];
      return { pickup: toScreen(pickup.x, 10.6, pickup.z), dropoff: toScreen(dropoff.x, 10.6, dropoff.z) };
    },

    dispose() {
      resizeObserver.disconnect();
      scene.traverse((object) => {
        if (object instanceof InstancedMesh) object.dispose();
        if (object instanceof Mesh || object instanceof Points || object instanceof Sprite) {
          object.geometry.dispose();
          for (const material of [object.material].flat() as Material[]) {
            for (const value of Object.values(material)) if (value instanceof Texture) value.dispose();
            material.dispose();
          }
        }
      });
      renderer.dispose();
    },
  };
}

/** A low sun from the right, a blue sky as fill, and a cool light on the left faces. */
function addLights(scene: Scene) {
  scene.add(new HemisphereLight(light(0x86bfe8), light(0xc9714a), 0.62 * Math.PI));

  const sun = new DirectionalLight(light(0xffa766), 2.35 * Math.PI);
  sun.position.set(90, 58, 26);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.12;
  Object.assign(sun.shadow.camera, { left: -58, right: 58, top: 50, bottom: -50, near: 10, far: 220 });
  scene.add(sun);

  const cool = new DirectionalLight(light(0x6fb7ff), 0.55 * Math.PI);
  cool.position.set(-40, 30, 70);
  scene.add(cool);
}

/** A sheet of 8 x 8 windows. */
function paintFacade(drawWindow: (g: CanvasRenderingContext2D, x: number, y: number) => void) {
  const texture = paint(512, 512, (g) => {
    for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) drawWindow(g, x * 64 + 15, y * 64 + 14);
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}

/** Collects boxes into one geometry, with facade coordinates that keep every window the same size. */
function createBoxBuilder(random: () => number) {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  type UV = [number, number];
  const blank: UV = [0.002, 0.002]; // a bit of plain wall
  const plain: [UV, UV, UV, UV] = [blank, blank, blank, blank];

  const quad = (corners: [Vec3, Vec3, Vec3, Vec3], normal: Vec3, uv: [UV, UV, UV, UV], color: Color) => {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      positions.push(...corners[i]);
      normals.push(...normal);
      uvs.push(...uv[i]);
      colors.push(color.r, color.g, color.b);
    }
  };

  return {
    /** `base` is the centre of the bottom face. `dimensions` are width, height and depth. */
    box([x, y, z]: Vec3, [width, height, depth]: Vec3, wall: string, hasWindows = true) {
      const color = new Color(wall);
      const [x0, x1, z0, z1] = [x - width / 2, x + width / 2, z - depth / 2, z + depth / 2];
      const top = y + height;
      const u = Math.floor(random() * 8) / 8;
      const v = Math.floor(random() * 8) / 8;
      const rows = Math.max(1, Math.round(height / 1.1)) / 8;

      const side = (a: UV, b: UV, length: number, normal: Vec3) => {
        const columns = Math.max(1, Math.round(length / 0.95)) / 8;
        quad(
          [[a[0], y, a[1]], [b[0], y, b[1]], [b[0], top, b[1]], [a[0], top, a[1]]],
          normal,
          hasWindows ? [[u, v], [u + columns, v], [u + columns, v + rows], [u, v + rows]] : plain,
          color,
        );
      };
      side([x0, z1], [x1, z1], width, [0, 0, 1]);
      side([x1, z1], [x1, z0], depth, [1, 0, 0]);
      side([x1, z0], [x0, z0], width, [0, 0, -1]);
      side([x0, z0], [x0, z1], depth, [-1, 0, 0]);
      quad(
        [[x0, top, z1], [x1, top, z1], [x1, top, z0], [x0, top, z0]],
        [0, 1, 0],
        plain,
        hasWindows ? color.clone().multiplyScalar(0.82) : color,
      );
    },
    geometry() {
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
      geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
      geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
      geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
      return geometry;
    },
  };
}

/** A flat strip along a route, just above the street. */
function ribbon(path: Point[]) {
  const positions: number[] = [];
  const uvs: number[] = [];
  const half = 0.55;
  let travelled = 0;
  for (let i = 1; i < path.length; i++) {
    const [ax, az] = toWorld(path[i - 1]);
    const [bx, bz] = toWorld(path[i]);
    const length = Math.hypot(bx - ax, bz - az);
    if (!length) continue;
    const [ux, uz] = [((bx - ax) / length) * half, ((bz - az) / length) * half];
    const [start, end] = [[ax - ux, az - uz], [bx + ux, bz + uz]];
    const corners = [
      [start[0] - uz, start[1] + ux, 0, 0],
      [start[0] + uz, start[1] - ux, 0, 1],
      [end[0] + uz, end[1] - ux, 1, 1],
      [end[0] - uz, end[1] + ux, 1, 0],
    ];
    for (const k of [0, 1, 2, 0, 2, 3]) {
      const [x, z, along, across] = corners[k];
      positions.push(x, 0.14, z);
      uvs.push((travelled + along * length) / 2.4, across);
    }
    travelled += length;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  return geometry;
}
