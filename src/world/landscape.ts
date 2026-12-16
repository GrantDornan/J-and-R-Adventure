import * as T from 'three';
import type { Ground, Point } from '../ground';

export const LIMITS = { west: -148, east: 151, north: -174, south: 120 };
export const WATER = 0.12;
export const MEADOW = { x: 1.2, z: 35 };
export const FALLS = { x: -142, z: 5 };
export const SUMMIT = { x: 7, z: -119 };
export const LOOKOUT = { x: 15, z: -105 };
export const LAKE = { x: 112, z: -1, rx: 45, rz: 52 };
export const riverZ = (x: number) => 4.5 + Math.sin((x - 2) / 16) * 2.8 + Math.sin((x - 2) / 37) * 1.2;
const riverWidth = (x: number) => 5.9 + Math.sin(x * 0.11) * 0.55;
const smooth = T.MathUtils.smoothstep;
const mix = T.MathUtils.lerp;
const clamp = T.MathUtils.clamp;
export const bridges = [2, 57].map((x) => ({ x, z: riverZ(x), halfWidth: 2.65, halfLength: 10.7 }));
const bridgeAt = (x: number, z: number) => bridges.find((bridge) => Math.abs(x - bridge.x) <= bridge.halfWidth && Math.abs(z - bridge.z) <= bridge.halfLength);

export const routeKnots: Point[] = [
  { x: 1, z: 43 }, { x: 2, z: 25 }, { x: 2, z: 16 }, { x: 2, z: -9 },
  { x: -6, z: -23 }, { x: -21, z: -29 }, { x: -38, z: -25 }, { x: -57, z: -32 },
  { x: -68, z: -45 }, { x: -65, z: -61 }, { x: -79, z: -76 }, { x: -93, z: -89 },
  { x: -86, z: -108 }, { x: -65, z: -112 }, { x: -43, z: -106 }, { x: -30, z: -116 },
  { x: -46, z: -132 }, { x: -48, z: -144 }, { x: -27, z: -147 }, { x: -8, z: -138 },
  { x: 7, z: -119 }, { x: 23, z: -119 }, { x: 41, z: -131 }, { x: 59, z: -127 },
  { x: 63, z: -111 }, { x: 48, z: -94 }, { x: 48, z: -80 }, { x: 72, z: -71 },
  { x: 94, z: -63 }, { x: 91, z: -53 }, { x: 74, z: -48 }, { x: 65, z: -38 },
  { x: 59, z: -23 }, { x: 57, z: riverZ(57) - 13 }, { x: 57, z: riverZ(57) + 12 },
  { x: 54, z: 29 }, { x: 41, z: 44 }, { x: 23, z: 50 }, { x: 10, z: 45 },
];

function curve(points: Point[], closed = false) {
  const spline = new T.CatmullRomCurve3(points.map(({ x, z }) => new T.Vector3(x, 0, z)), closed, 'centripetal');
  return spline.getSpacedPoints(Math.ceil(spline.getLength() / 1.65)).map(({ x, z }) => ({ x, z }));
}
export const mainRoute = curve(routeKnots, true);
const sideRoutes = [
  curve([SUMMIT, { x: 11, z: -112 }, LOOKOUT]),
  curve([{ x: 2, z: 29 }, { x: 10, z: 33 }, { x: 21, z: 35 }]),
  curve([{ x: -6, z: -23 }, { x: -27, z: -20 }, { x: -42, z: -24 }, { x: -49, z: -28 }]),
  curve([{ x: 68, z: -42 }, { x: 72, z: -36 }, { x: 76, z: -35.3 }]),
];
const routeCells = new Map<string, Point[]>();
const CELL = 8;
for (const point of [...mainRoute, ...sideRoutes.flat()]) {
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      const key = `${Math.floor(point.x / CELL) + i},${Math.floor(point.z / CELL) + j}`;
      const samples = routeCells.get(key) ?? [];
      samples.push(point);
      routeCells.set(key, samples);
    }
  }
}
export function trailDistance(x: number, z: number) {
  const samples = routeCells.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? [];
  let nearest = 144;
  for (const sample of samples) nearest = Math.min(nearest, (x - sample.x) ** 2 + (z - sample.z) ** 2);
  return Math.sqrt(nearest);
}

export function shoreline(x: number, z: number) {
  const river = x < 110 ? Math.abs(z - riverZ(x)) - riverWidth(x) : 45;
  const lake = (Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz) - 1) * 43;
  return Math.min(river, lake);
}

function hill(x: number, z: number, centerX: number, centerZ: number, w: number, d: number, height: number) {
  return height * Math.exp(-(((x - centerX) / w) ** 2 + ((z - centerZ) / d) ** 2));
}

function shape(x: number, z: number) {
  const texture = Math.sin(x * 0.083 + z * 0.031) * Math.cos(z * 0.076) * 0.49
    + Math.sin(z * 0.037 - x * 0.041) * 0.42
    + Math.sin(x * 0.21 + z * 0.11) * 0.09;
  const upland = 1.28 + texture
    + hill(x, z, 3, -118, 49, 38, 36)
    + hill(x, z, -38, -128, 70, 45, 12)
    + hill(x, z, -89, -52, 34, 39, 7)
    + hill(x, z, 35, 76, 28, 39, 4.2)
    + hill(x, z, -93, 73, 48, 50, 7)
    + hill(x, z, 105, -120, 37, 28, 8.5);
  const peak = Math.hypot((x - SUMMIT.x) / 1.13, z - SUMMIT.z);
  const crest = mix(41.3, upland, smooth(peak, 4.8, 15.5));
  const ledge = Math.hypot((x - LOOKOUT.x) / 1.22, z - LOOKOUT.z);
  const land = mix(36.4, crest, smooth(ledge, 1.8, 7.5));
  const wet = shoreline(x, z);
  if (wet < 5.3) return mix(-1.55, Math.min(land, 1.8), smooth(wet, -5.5, 5.3));
  if (wet < 17) return mix(Math.min(land, 1.8), land, smooth(wet, 5.3, 17));
  return land;
}

const STEP = 1.25;
const MIN_X = -164;
const MIN_Z = -189;
const COLS = 270;
const ROWS = 260;
const heights = new Float32Array((COLS + 1) * (ROWS + 1));
const index = (x: number, z: number) => z * (COLS + 1) + x;
for (let z = 0; z <= ROWS; z++) {
  for (let x = 0; x <= COLS; x++) heights[index(x, z)] = shape(MIN_X + STEP * x, MIN_Z + STEP * z);
}

export function terrainHeight(x: number, z: number) {
  const fx = clamp((x - MIN_X) / STEP, 0, COLS - 0.0001);
  const fz = clamp((z - MIN_Z) / STEP, 0, ROWS - 0.0001);
  const i = Math.floor(fx), j = Math.floor(fz);
  const u = fx - i, v = fz - j;
  const a = heights[index(i, j)], b = heights[index(i + 1, j)];
  const c = heights[index(i, j + 1)], d = heights[index(i + 1, j + 1)];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}

export function deckHeight(bridge: typeof bridges[number], z: number) {
  const center = 1.34;
  const end = bridge.z + Math.sign(z - bridge.z) * bridge.halfLength;
  const ground = terrainHeight(bridge.x, end);
  return mix(center, Math.max(ground, WATER + 0.22) + 0.035, smooth(Math.abs(z - bridge.z), 5, bridge.halfLength));
}

export type Obstacle = { x: number; z: number; top: number } & (
  { radius: number } | { halfX: number; halfZ: number; rotation?: number }
);
export interface Interest extends Point { label: string }
export interface OutdoorGround extends Ground {
  obstacles: Obstacle[];
  interests: Interest[];
  safeSurface(x: number, z: number): boolean;
}
export const practiceRock = { x: -2.65, z: 27.9, radius: 0.98, rise: 0.54 };
export const meadowLog = { x: 5.7, z: 28.1, halfX: 2.0, halfZ: 0.30, rotation: 0, rise: 0.51 };
export const forestLog = { x: -27.5, z: -20.6, halfX: 2.2, halfZ: 0.36, rotation: Math.PI / 2, rise: 0.63 };
export const dock = { x: 81.1, z: -35.3, halfX: 7.4, halfZ: 1.42, top: 0.72 };
export const stones = Array.from({ length: 8 }, (_, i) => {
  const x = -10.5 + Math.sin(i * 1.45) * 0.58;
  return { x, z: riverZ(x) - 5.6 + i * 1.58, radius: i % 3 === 1 ? 0.83 : 0.73, top: i === 0 || i === 7 ? 0.66 : 0.51 + (i % 3) * 0.09 };
});

function overlap(obstacle: Obstacle, x: number, z: number, margin = 0) {
  const dx = x - obstacle.x, dz = z - obstacle.z;
  if ('radius' in obstacle) return (obstacle.radius + margin) ** 2 - (dx * dx + dz * dz);
  const angle = obstacle.rotation ?? 0;
  const alpha = Math.cos(angle), beta = Math.sin(angle);
  return Math.min(obstacle.halfX + margin - Math.abs(dx * alpha - dz * beta),
    obstacle.halfZ + margin - Math.abs(dx * beta + dz * alpha));
}

export function createGround(): OutdoorGround {
  const obstacles: Obstacle[] = [
    ...[practiceRock, meadowLog, forestLog].map((item) => ({ ...item, top: terrainHeight(item.x, item.z) + item.rise })),
    ...stones, dock,
  ];
  for (const bridge of bridges) {
    for (const side of [-1, 1]) {
      obstacles.push({ x: bridge.x + side * bridge.halfWidth, z: bridge.z, halfX: 0.12, halfZ: bridge.halfLength - 0.7, top: 2.15 });
    }
  }
  const interests: Interest[] = [
    { x: -2.7, z: 33.0, label: 'wildflowers' },
    { x: -46.2, z: -31.7, label: 'stump' },
    { x: -77.8, z: -70.2, label: 'ferns' },
    { x: 80.2, z: -40.3, label: 'butterflies' },
  ];
  function base(x: number, z: number) {
    const bridge = bridgeAt(x, z);
    return bridge ? Math.max(deckHeight(bridge, z), terrainHeight(x, z)) : terrainHeight(x, z);
  }
  function surface(x: number, z: number) {
    let height = base(x, z);
    for (const obstacle of obstacles) if (overlap(obstacle, x, z) > 0) height = Math.max(height, obstacle.top);
    return height;
  }
  function safeSurface(x: number, z: number) {
    return base(x, z) > WATER + 0.14 || overlap(dock, x, z) > 0 || stones.some((stone) => overlap(stone, x, z) > 0);
  }
  return {
    obstacles, interests, surface, safeSurface,
    blocked(x, z, feet, radius, step, from) {
      if (x < LIMITS.west + radius || x > LIMITS.east - radius || z < LIMITS.north + radius || z > LIMITS.south - radius) return true;
      const height = base(x, z);
      if (height > feet + step + 0.036) return true;
      for (const obstacle of obstacles) {
        if (obstacle.top <= feet + step + 0.014) continue;
        const depth = overlap(obstacle, x, z, radius);
        if (depth <= 0) continue;
        // A character stepping off the top may still overlap the side. Let them move out.
        if (from && depth < overlap(obstacle, from.x, from.z, radius)) continue;
        return true;
      }
      // Ground-level movement stops at the shallows. A leap can reach the nearby stones.
      return feet < WATER + 0.34 && !safeSurface(x, z);
    },
  };
}

export function terrain() {
  const positions = new Float32Array(heights.length * 3);
  const colors = new Float32Array(positions.length);
  const uv = new Float32Array(heights.length * 2);
  const indices: number[] = [];
  const turf = new T.Color(0x8eb15a), moss = new T.Color(0x5e924e), sunGrass = new T.Color(0xb7bd64);
  const forest = new T.Color(0x608b55), path = new T.Color(0xd7af76), sand = new T.Color(0xc9b485);
  const wet = new T.Color(0x698f79), rock = new T.Color(0x7f8c82), summit = new T.Color(0x9ba47e);
  const brush = new T.Color();
  for (let j = 0; j <= ROWS; j++) {
    for (let i = 0; i <= COLS; i++) {
      const k = index(i, j), x = MIN_X + STEP * i, z = MIN_Z + STEP * j, y = heights[k];
      positions.set([x, y, z], k * 3);
      uv.set([x / 6.5, z / 6.5], k * 2);
      const mottle = 0.5 + 0.27 * Math.sin(x * 0.112 - z * 0.063) * Math.cos(z * 0.14)
        + 0.10 * Math.sin(x * 0.52 + z * 0.43) + 0.07 * Math.sin(x * 1.6 - z * 0.92);
      brush.copy(turf).lerp(moss, smooth(mottle, 0.15, 0.73) * 0.82).lerp(sunGrass, mottle * (z > 0 ? 0.59 : 0.22));
      if (z < -13) brush.lerp(forest, smooth(-z, 13, 33) * (0.56 + 0.22 * mottle));
      if (y > 12) brush.lerp(rock, smooth(y, 12, 42) * 0.71).lerp(summit, smooth(y, 31, 43) * 0.58);
      const distance = trailDistance(x, z);
      brush.lerp(path, (1 - smooth(distance + (mottle - 0.5) * 0.68, 0.72, 2.38)) * 0.93);
      if (shoreline(x, z) < 2.8) brush.lerp(sand, (1 - smooth(shoreline(x, z), -0.5, 2.8)) * 0.84);
      if (y < 0.4) brush.lerp(wet, (1 - smooth(y, -0.5, 0.4)) * 0.88);
      colors.set([brush.r, brush.g, brush.b], k * 3);
      if (i < COLS && j < ROWS) indices.push(k, index(i, j + 1), k + 1, k + 1, index(i, j + 1), index(i + 1, j + 1));
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new T.BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, map: groundGrain() }));
  mesh.receiveShadow = true;
  return mesh;
}


function groundGrain() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#f1f1f1';
  context.fillRect(0, 0, 256, 256);
  let seed = 7903;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let n = 0; n < 12000; n++) {
    const opacity = random() * 0.15;
    context.fillStyle = random() > 0.48 ? `rgba(255,255,255,${opacity})` : `rgba(58,53,39,${opacity})`;
    context.fillRect(random() * 256, random() * 256, 0.7 + random() * 3.4, 0.7 + random() * 3.6);
  }
  const texture = new T.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}
