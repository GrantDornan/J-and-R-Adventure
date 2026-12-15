import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Point } from '../ground';
import {
  bridges, deckHeight, dock, FALLS, forestLog, LIMITS, meadowLog, MEADOW,
  practiceRock, riverZ, shoreline, stones, LOOKOUT, terrainHeight, trailDistance, WATER,
  type OutdoorGround,
} from './landscape';

const rng = T.MathUtils.seededRandom;
const random = () => rng();
const range = (min: number, max: number) => min + (max - min) * random();
const palette = <TItem>(items: readonly TItem[]) => items[Math.floor(random() * items.length)];
const cube = new T.BoxGeometry(1, 1, 1);
const sphere = new T.IcosahedronGeometry(1, 1);
const stoneGeometry = new T.CylinderGeometry(0.86, 1, 1, 8);
const pineGeometry = new T.ConeGeometry(1, 1, 8);
const cylinder = new T.CylinderGeometry(0.72, 1, 1, 8);
const petalGeometry = mergeGeometries(Array.from({ length: 5 }, (_, i) => {
  const theta = i * Math.PI * 0.4;
  return new T.SphereGeometry(1, 6, 4).scale(0.37, 0.19, 0.62)
    .rotateY(theta).translate(Math.sin(theta) * 0.51, 0, Math.cos(theta) * 0.51);
}));
const bladeGeometry = new T.BufferGeometry();
bladeGeometry.setAttribute('position', new T.Float32BufferAttribute([
  -0.16, 0, 0, 0.14, 0, 0, 0.24, 1, 0.02,
  0.07, 0, 0.1, 0.33, 0, 0.15, 0.68, 0.76, 0.26,
  -0.29, 0, -0.14, -0.06, 0, -0.14, -0.56, 0.64, -0.33,
], 3));
bladeGeometry.computeVertexNormals();

class Batch {
  private entries: { transform: T.Matrix4; color: T.Color }[] = [];
  private object = new T.Object3D();

  constructor(private geometry: T.BufferGeometry, private material: T.Material, private shadows = false) {}

  add(x: number, y: number, z: number, w: number, h: number, d: number, color: number, yaw = 0, rx = 0, rz = 0) {
    this.object.position.set(x, y, z);
    this.object.scale.set(w, h, d);
    this.object.rotation.set(rx, yaw, rz);
    this.object.updateMatrix();
    this.entries.push({ transform: this.object.matrix.clone(), color: new T.Color(color) });
  }

  between(a: T.Vector3, b: T.Vector3, width: number, depth: number, color: number) {
    this.object.position.copy(a).lerp(b, 0.5);
    this.object.scale.set(width, a.distanceTo(b), depth);
    this.object.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    this.object.updateMatrix();
    this.entries.push({ transform: this.object.matrix.clone(), color: new T.Color(color) });
  }

  addTo(scene: T.Scene) {
    if (!this.entries.length) return;
    const mesh = new T.InstancedMesh(this.geometry, this.material, this.entries.length);
    this.entries.forEach(({ transform, color }, i) => { mesh.setMatrixAt(i, transform); mesh.setColorAt(i, color); });
    mesh.castShadow = this.shadows;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    scene.add(mesh);
  }
}

export function buildScenery(scene: T.Scene, ground: OutdoorGround) {
  rng(249113);
  const solid = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.91, flatShading: true });
  const foliage = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, side: T.DoubleSide, flatShading: true });
  const wood = new Batch(cube, solid, true);
  const poles = new Batch(cylinder, solid, true);
  const crowns = new Batch(pineGeometry, solid, true);
  const leaves = new Batch(sphere, solid, true);
  const rocks = new Batch(stoneGeometry, solid, true);
  const blades = new Batch(bladeGeometry, foliage);
  const petals = new Batch(petalGeometry, solid);
  const centers = new Batch(sphere, solid);
  const addBox = (x: number, y: number, z: number, w: number, h: number, d: number, color: number, yaw = 0, rx = 0, rz = 0) => wood.add(x, y, z, w, h, d, color, yaw, rx, rz);
  const plankColors = [0xb88756, 0xc69661, 0xbd8d5d, 0xcb9e6e, 0xa9774a];
  const timber = 0x78543d;

  for (const bridge of bridges) {
    const boards = 60;
    for (let i = 0; i < boards; i++) {
      const z = bridge.z - bridge.halfLength + (i + 0.5) * 2 * bridge.halfLength / boards;
      const top = deckHeight(bridge, z);
      addBox(bridge.x, top - 0.09, z, bridge.halfWidth * 2 + 0.15, 0.18, 2 * bridge.halfLength / boards - 0.012, palette(plankColors));
    }
    for (const side of [-1, 1]) {
      const x = bridge.x + side * bridge.halfWidth;
      for (let i = -4; i <= 4; i++) {
        const z = bridge.z + i * 2.42;
        const y = deckHeight(bridge, z);
        addBox(x, y + 0.41, z, 0.22, 0.93, 0.23, timber);
        addBox(x, y + 0.91, z, 0.28, 0.1, 0.27, 0xd1a775);
        if (i % 2 === 0) addBox(x - side * 0.38, (y - 1.08) / 2, z, 0.27, y + 1.08, 0.33, timber);
        if (i === 4) continue;
        for (const height of [0.43, 0.73]) {
          wood.between(new T.Vector3(x, y + height, z), new T.Vector3(x, deckHeight(bridge, z + 2.42) + height, z + 2.42), 0.11, 0.13, timber);
        }
      }
    }
  }

  for (const stone of [...stones, { ...practiceRock, top: terrainHeight(practiceRock.x, practiceRock.z) + practiceRock.rise }]) {
    const bottom = terrainHeight(stone.x, stone.z) - 0.08;
    rocks.add(stone.x, (stone.top + bottom) / 2, stone.z, stone.radius * 1.06, stone.top - bottom, stone.radius * 1.04, palette([0x8e9b91, 0xa3a499, 0x7d9290]), range(0, 6));
  }
  for (const log of [meadowLog, forestLog]) {
    const y = terrainHeight(log.x, log.z) + log.rise - log.halfZ;
    const along = new T.Vector3(Math.cos(log.rotation), 0, Math.sin(log.rotation));
    const center = new T.Vector3(log.x, y, log.z);
    const end = (offset: number) => center.clone().addScaledVector(along, offset);
    poles.between(end(-log.halfX), end(log.halfX), log.halfZ, log.halfZ, 0x7d573c);
    for (const sign of [-1, 1]) {
      const edge = log.halfX * sign;
      poles.between(end(edge - sign * 0.016), end(edge + sign * 0.018), log.halfZ * 0.83, log.halfZ * 0.83, 0xd1ab71);
      poles.between(end(edge + sign * 0.019), end(edge + sign * 0.035), log.halfZ * 0.56, log.halfZ * 0.56, 0xb68858);
    }
    for (let i = 0; i < 6; i++) {
      const point = end(range(-1.5, 1.5));
      leaves.add(point.x, y + log.halfZ * 0.67, point.z, range(0.12, 0.29), 0.06, 0.15, palette([0x608d50, 0x718e41]));
    }
  }
  const stump = ground.interests[1];
  const stumpY = terrainHeight(stump.x, stump.z);
  poles.add(stump.x, stumpY + 0.24, stump.z, 0.56, 0.56, 0.56, 0x684a37);
  poles.add(stump.x, stumpY + 0.53, stump.z, 0.46, 0.045, 0.46, 0xd4b27b);
  ground.obstacles.push({ x: stump.x, z: stump.z, radius: 0.49, top: stumpY + 0.53 });

  const cabin = { x: 23, z: 33 };
  const y = terrainHeight(cabin.x, cabin.z);
  const w = 8.2, d = 5.6;
  addBox(cabin.x, y + 0.16, cabin.z, w + 0.19, 0.42, d + 0.18, 0x797969);
  addBox(cabin.x, y + 1.65, cabin.z, w, 2.97, d, 0xd39a62);
  for (let i = 0; i < 13; i++) {
    const height = y + 0.37 + i * 0.21;
    for (const sign of [-1, 1]) {
      addBox(cabin.x, height, cabin.z + sign * d / 2, w + 0.09, 0.195, 0.09, palette([0xcc9363, 0xd7a26d, 0xdba774, 0xc58c5d]));
      addBox(cabin.x + sign * w / 2, height, cabin.z, 0.093, 0.19, d, palette([0xd19b66, 0xcf935f, 0xd4a173]));
    }
  }
  const gable = new T.BufferGeometry();
  gable.setAttribute('position', new T.Float32BufferAttribute([
    -w / 2, 0, -d / 2, -w / 2, 0, d / 2, -w / 2, 1.51, 0,
    w / 2, 0, d / 2, w / 2, 0, -d / 2, w / 2, 1.51, 0,
  ], 3));
  gable.computeVertexNormals();
  const ends = new T.Mesh(gable, new T.MeshStandardMaterial({ color: 0xcd975f, side: T.DoubleSide }));
  ends.position.set(cabin.x, y + 3.07, cabin.z);
  scene.add(ends);
  for (const sign of [-1, 1]) {
    addBox(cabin.x, y + 3.78, cabin.z + sign * 1.65, w + 1.15, 0.2, 3.78, 0x854940, 0, sign * 0.47);
    for (let i = 0; i < 8; i++) {
      const offset = i * 0.42 + 0.15;
      addBox(cabin.x, y + 4.64 - offset * 0.49, cabin.z + sign * offset, w + 1.16, 0.045, 0.065, i % 2 ? 0x925248 : 0x754039);
    }
  }
  addBox(cabin.x, y + 4.61, cabin.z, w + 1.18, 0.16, 0.19, 0x733e36);
  addBox(cabin.x + 2.45, y + 4.52, cabin.z - 1.09, 0.63, 1.83, 0.6, 0x916457);
  addBox(cabin.x + 2.45, y + 5.47, cabin.z - 1.09, 0.78, 0.2, 0.75, 0x6d5550);
  addBox(cabin.x, y + 0.34, cabin.z + 3.39, 6.5, 0.23, 1.35, 0x916444);
  addBox(cabin.x, y + 0.11, cabin.z + 4.19, 2.38, 0.24, 0.32, 0xaa8054);
  addBox(cabin.x, y + 1.32, cabin.z + 2.86, 1.19, 2.15, 0.13, 0x416659);
  addBox(cabin.x, y + 1.96, cabin.z + 2.95, 0.63, 0.48, 0.034, 0xadc7bf);
  addBox(cabin.x + 0.41, y + 1.26, cabin.z + 2.98, 0.08, 0.09, 0.077, 0xe5bd63);
  for (const offset of [-2.46, 2.46]) {
    const x = cabin.x + offset;
    addBox(x, y + 1.83, cabin.z + 2.86, 1.31, 1.16, 0.14, 0xeee0b8);
    addBox(x, y + 1.86, cabin.z + 2.95, 1.02, 0.91, 0.075, 0x6e9e9b);
    addBox(x, y + 1.86, cabin.z + 3.01, 0.075, 0.93, 0.03, 0xf1ddb4);
    addBox(x, y + 1.86, cabin.z + 3.01, 1.04, 0.075, 0.03, 0xf1ddb4);
    addBox(x, y + 1.28, cabin.z + 3.06, 1.42, 0.19, 0.21, 0x765342);
  }
  ground.obstacles.push({ x: cabin.x, z: cabin.z, halfX: w / 2, halfZ: d / 2, top: y + 4.5 });
  addBicycle(scene, cabin.x - 3.25, terrainHeight(cabin.x - 3.25, cabin.z + 5.4), cabin.z + 5.4);

  for (let i = 0; i < 28; i++) {
    const x = dock.x - dock.halfX + (i + 0.5) * dock.halfX * 2 / 28;
    addBox(x, dock.top - 0.07, dock.z, 0.35, 0.14, dock.halfZ * 2, palette(plankColors));
  }
  for (const side of [-1, 1]) {
    for (const offset of [-3.4, 0, 3.4, 4.95]) {
      const x = dock.x + offset, z = dock.z + side * 1.18;
      const bottom = terrainHeight(x, z) - 0.22;
      addBox(x, (dock.top + 0.18 + bottom) / 2, z, 0.23, dock.top + 0.18 - bottom, 0.23, timber);
    }
  }

  for (const edge of [
    [{ x: LIMITS.west, z: LIMITS.south }, { x: LIMITS.east, z: LIMITS.south }],
    [{ x: LIMITS.east, z: LIMITS.south }, { x: LIMITS.east, z: LIMITS.north }],
    [{ x: LIMITS.east, z: LIMITS.north }, { x: LIMITS.west, z: LIMITS.north }],
    [{ x: LIMITS.west, z: LIMITS.north }, { x: LIMITS.west, z: LIMITS.south }],
  ]) {
    const [a, b] = edge;
    const count = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) / 4.2);
    let last: T.Vector3 | undefined;
    for (let i = 0; i <= count; i++) {
      const x = T.MathUtils.lerp(a.x, b.x, i / count), z = T.MathUtils.lerp(a.z, b.z, i / count);
      const y = Math.max(terrainHeight(x, z), WATER - 0.45);
      const here = new T.Vector3(x, y, z);
      addBox(x, y + 0.64, z, 0.2, 1.68, 0.23, 0x7c6245);
      addBox(x, y + 1.5, z, 0.26, 0.08, 0.27, 0x9e7e56);
      if (last) {
        for (const h of [0.49, 1.01]) {
          wood.between(last.clone().add(new T.Vector3(0, h, 0)), here.clone().add(new T.Vector3(0, h, 0)), 0.12, 0.16, 0x987450);
        }
      }
      last = here;
    }
  }

  function boulder(x: number, z: number, width: number, height: number, color: number, solidRock = true) {
    const y = terrainHeight(x, z);
    rocks.add(x, y + height * 0.27, z, width, height * 1.46, width * 0.9, color, range(0, 6), range(-0.11, 0.11), range(-0.14, 0.14));
    if (solidRock) ground.obstacles.push({ x, z, radius: width * 0.87, top: y + height * 0.98 });
  }
  for (const [x, z, w, h] of [[-7,-127,4.7,5.6],[-9,-123,3.5,6.7],[-13,-127,3.8,4.5],[-13,-121,3,3.5],[-4,-128,3.1,3.9],[16,-113,1.2,0.56],[17,-115,0.85,0.52],[17,-116,0.6,0.46]]) {
    boulder(x, z, w, h, palette([0x88918b, 0x9a9c8e, 0x7a8983]));
  }
  for (let i = 0; i < 52; i++) {
    const x = range(-124, 116), z = range(-145, 103);
    if (trailDistance(x, z) < 3.9 || shoreline(x, z) < 0 || Math.hypot(x - MEADOW.x, z - MEADOW.z) < 22) continue;
    const mountain = terrainHeight(x, z) > 14;
    boulder(x, z, range(0.7, mountain ? 3 : 1.8), range(0.48, mountain ? 2.4 : 1.3), palette([0x89967f, 0x8f9b91, 0x727e76, 0xa1a68f]));
  }

  const planted: Point[] = [];
  function tree(x: number, z: number, size: number, deciduous: boolean, collision = true) {
    const y = terrainHeight(x, z);
    if (collision && (trailDistance(x, z) < (deciduous ? 4.6 : 3.5) || shoreline(x, z) < 1.5
      || planted.some((tree) => Math.hypot(x - tree.x, z - tree.z) < 2.1))) return;
    planted.push({ x, z });
    const radius = size * (deciduous ? 0.064 : 0.048);
    poles.add(x, y + size * 0.39, z, radius, size * 0.83, radius, palette([0x73533b, 0x77583e, 0x624b3b]));
    if (deciduous) {
      const colors = [0x759e4f, 0x7ba850, 0x638e4d, 0x93ad53];
      for (const [ox, oy, oz, m] of [[0,0.71,0,1],[-0.17,0.73,0.09,0.74],[0.16,0.83,-0.11,0.83],[0.01,0.96,0,0.69],[0.1,0.73,0.17,0.72]]) {
        leaves.add(x + size * ox, y + size * oy, z + size * oz, size * 0.37 * m, size * 0.33 * m, size * 0.37 * m, palette(colors), range(0, 7));
      }
    } else {
      const tint = palette([[0x365f4d, 0x457451, 0x568254], [0x466b4b, 0x527c4d, 0x668b52], [0x3d6859, 0x4d7d67, 0x5a896a]]);
      for (let i = 0; i < 3; i++) {
        const rad = size * (0.31 - i * 0.057);
        crowns.add(x, y + size * (0.48 + i * 0.224), z, rad, size * (0.56 - i * 0.047), rad, tint[i], range(0, 0.8), 0, range(-0.05, 0.05));
      }
    }
    if (collision) ground.obstacles.push({ x, z, radius: radius * 1.33, top: y + size * 0.64 });
  }

  for (const [x, z, radius, count] of [
    [-22,-36,17,18],[-46,-20,17,22],[-63,-39,17,25],[-82,-53,16,22],[-100,-78,19,27],
    [-76,-95,15,18],[-57,-85,20,26],[-15,-73,24,24],[37,-69,22,22],[69,-92,20,17],
    [92,-71,19,19],[57,-37,12,14],[103,-56,13,11],[112,46,25,25],[65,52,18,18],
    [-26,74,24,23],[-65,31,27,29],[-100,24,15,17],[-115,-16,22,25],[137,66,20,19],
  ]) {
    for (let i = 0; i < count; i++) {
      const a = range(0, 6.29), r = Math.sqrt(random()) * radius;
      tree(x + Math.cos(a) * r, z + Math.sin(a) * r, range(4.1, 10.3), random() > 0.75);
    }
  }
  for (const [x, z, size] of [[-12,19,6.7],[13,14,5.0],[27,22,6.2],[-18,48,7.5],[40,24,6.5],[49,32,6.1],[75,-40,4.8],[-10,-19,6.3]]) tree(x, z, size, true);

  const grassColors = [0x819f4b, 0x709849, 0x597c3d, 0xa5ac60, 0x6e8f4e, 0xb7b96f];
  for (let i = 0; i < 6600; i++) {
    const x = i < 3800 ? range(-35, 47) : range(-126, 126);
    const z = i < 3800 ? range(-16, 65) : range(-148, 103);
    const distance = trailDistance(x, z);
    if (distance < range(1.3, 2.7) || shoreline(x, z) < range(-0.3, 1.1) || (Math.abs(x - cabin.x) < 4.3 && Math.abs(z - cabin.z) < 3)) continue;
    const height = range(0.115, 0.47) * (distance < 3.4 ? 0.57 : 1);
    blades.add(x, terrainHeight(x, z) - 0.03, z, range(0.13, 0.33), height, 0.34, palette(grassColors), range(0, 6));
  }
  const flowerGroups = [
    [-6,31,5,90], [5.8,34.9,4.5,80], [-6.8,23.5,4,62], [7.7,20.7,5.1,75],
    [11.6,42.7,4.5,65], [16.5,31.3,4.8,58], [28.8,31.6,3,31], [-17,40,4.9,55],
    [-33,25,6,60], [14,12,4,33], [51,35,5,46], [77,-40,5,42], [76,-46,5,37],
    [-44,-29,4,17], [-80,-71,4,25], [9,-116,4,28],
  ];
  for (const [x, z, r, count] of flowerGroups) {
    const colors = palette([[0xf3ead5, 0xffe38c, 0xffd26f], [0xf4e5e0, 0xdc92aa, 0xeeabc1], [0xd5c8ed, 0xa4a2dc, 0xbab0eb], [0xfce9a1, 0xfae7ba, 0xf4f0d8]]);
    for (let i = 0; i < count; i++) {
      const a = range(0, 6.28), distance = Math.sqrt(random()) * r;
      const xx = x + Math.cos(a) * distance, zz = z + Math.sin(a) * distance;
      if (trailDistance(xx, zz) < 1.76 || shoreline(xx, zz) < 0) continue;
      const y = terrainHeight(xx, zz), h = range(0.13, 0.42), size = range(0.065, 0.133);
      blades.add(xx, y, zz, 0.13, h * 0.7, 0.18, 0x608740, range(0, 6));
      centers.add(xx, y + h / 2, zz, 0.017, h / 1.9, 0.017, 0x587b42);
      petals.add(xx, y + h, zz, size, size, size, palette(colors), range(0, 6), range(-0.29, 0.29), range(-0.3, 0.3));
      centers.add(xx, y + h + 0.017, zz, size * 0.34, 0.024, size * 0.34, palette([0xeca73b, 0xedc75a, 0x874f49]));
    }
  }
  for (let i = 0; i < 120; i++) {
    const x = range(-102, 82), z = range(-88, -12);
    if (trailDistance(x, z) < 1.85 || shoreline(x, z) < 0.4) continue;
    const y = terrainHeight(x, z), scale = range(0.35, 0.85);
    for (let step = 0; step < 6; step++) blades.add(x, y, z, scale, scale * 0.8, scale, palette([0x548459, 0x5c975e, 0x678f4f]), step * Math.PI / 3, 0.27);
  }

  function sign(x: number, z: number, title: string, symbol: string, rotation = 0) {
    const y = terrainHeight(x, z);
    const group = new T.Group();
    group.position.set(x, y, z);
    group.rotation.y = rotation;
    const post = new T.Mesh(cube, new T.MeshStandardMaterial({ color: timber }));
    post.position.y = 0.68;
    post.scale.set(0.12, 1.38, 0.13);
    post.castShadow = true;
    group.add(post);
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512;
    signCanvas.height = 176;
    const ctx = signCanvas.getContext('2d')!;
    ctx.fillStyle = '#455f45';
    ctx.fillRect(0, 0, 512, 176);
    ctx.strokeStyle = '#dbc88f';
    ctx.lineWidth = 7;
    ctx.strokeRect(13, 13, 486, 150);
    ctx.fillStyle = '#f4e8be';
    ctx.textAlign = 'center';
    ctx.font = 'bold 51px Georgia';
    ctx.fillText(title, 256, 82, 457);
    ctx.font = 'bold 48px system-ui';
    ctx.fillText(symbol, 256, 138);
    const map = new T.CanvasTexture(signCanvas);
    map.colorSpace = T.SRGBColorSpace;
    const face = new T.Mesh(new T.PlaneGeometry(1.9, 0.66), new T.MeshStandardMaterial({ map, roughness: 1, side: T.DoubleSide }));
    face.position.set(0, 1.2, 0.075);
    group.add(face);
    const back = new T.Mesh(cube, new T.MeshStandardMaterial({color: 0x604b36}));
    back.position.y = 1.2;
    back.scale.set(1.92, 0.68, 0.135);
    group.add(back);
    scene.add(group);
  }
  sign(4.9, 18.8, 'Forest Trail', '↑');
  sign(-31.6, -27.8, 'Lookout', '↑', 0.71);
  sign(13.6, -123.5, 'Lakeshore', '→', 0.2);
  sign(9.4, -121, 'Valley View', '↗', 2.75);
  const benchX = LOOKOUT.x + 2.4, benchZ = LOOKOUT.z - 0.7, benchY = terrainHeight(benchX, benchZ);
  for (const offset of [-0.83, 0.83]) addBox(benchX + offset, benchY + 0.17, benchZ, 0.25, 0.37, 0.42, timber);
  addBox(benchX, benchY + 0.38, benchZ, 2.1, 0.12, 0.54, 0xa47a51);
  ground.obstacles.push({ x: benchX, z: benchZ, halfX: 1.05, halfZ: 0.27, top: benchY + 0.44 });
  sign(60, -20.5, 'Meadow', '↑', Math.PI);

  for (let i = 0; i < 19; i++) {
    const z = FALLS.z + range(-8.5, 8.5), x = FALLS.x - range(0.5, 6);
    const height = range(5, 12) * (1 - Math.max(0, 4 - Math.abs(z - FALLS.z)) * 0.18);
    boulder(x, z, range(2.4, 5.8), height, palette([0x7e9b8a, 0x6e8e84, 0x9aa693]), false);
  }
  for (const batch of [wood, poles, crowns, leaves, rocks, blades, petals, centers]) batch.addTo(scene);
  return buildButterflies(scene);
}

function addBicycle(scene: T.Scene, x: number, y: number, z: number) {
  const bike = new T.Group();
  bike.position.set(x, y + 0.03, z);
  bike.rotation.y = -0.25;
  bike.rotation.x = -0.1;
  const green = new T.MeshStandardMaterial({color: 0x4e974d, roughness: 0.66});
  const rubber = new T.MeshStandardMaterial({color: 0x303c32, roughness: 0.9});
  const cream = new T.MeshStandardMaterial({color: 0xd9d7ad, roughness: 0.74});
  const tire = new T.TorusGeometry(0.265, 0.037, 8, 22);
  const rim = new T.TorusGeometry(0.227, 0.014, 6, 20);
  function rod(a: number[], b: number[], width: number, material = green) {
    const from = new T.Vector3(...a), to = new T.Vector3(...b);
    const mesh = new T.Mesh(new T.CylinderGeometry(width, width, from.distanceTo(to), 7), material);
    mesh.position.copy(from).lerp(to, 0.5);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.sub(from).normalize());
    bike.add(mesh);
  }
  const rear = [-0.5, 0.3, 0], front = [0.55, 0.3, 0], seat = [-0.22, 0.74, 0];
  const crank = [-0.04, 0.31, 0], fork = [0.38, 0.67, 0], bar = [0.35, 0.92, 0];
  for (const where of [rear, front]) {
    for (const [geometry, material] of [[tire, rubber], [rim, cream]] as const) {
      const wheel = new T.Mesh(geometry, material);
      wheel.position.set(where[0], where[1], where[2]);
      bike.add(wheel);
    }
    for (let i = 0; i < 4; i++) {
      const theta = Math.PI * i / 4;
      rod([where[0] - Math.cos(theta) * 0.22, where[1] - Math.sin(theta) * 0.22, 0],
        [where[0] + Math.cos(theta) * 0.22, where[1] + Math.sin(theta) * 0.22, 0], 0.007, cream);
    }
  }
  for (const [a, b] of [[rear, seat], [rear, crank], [crank, seat], [crank, fork], [seat, fork], [fork, front], [fork, bar]]) rod(a, b, 0.027);
  rod([-0.34, 0.78, 0], [-0.13, 0.78, 0], 0.046, rubber);
  rod([0.35, 0.92, -0.22], [0.35, 0.92, 0.22], 0.022, rubber);
  scene.add(bike);
}

function buildButterflies(scene: T.Scene) {
  const wings = new T.CircleGeometry(0.074, 8);
  const butterflies = [
    [3,33], [5,31], [-4,32], [7,25], [10,37], [79,-40], [81,-39], [8,-116],
  ].map(([x, z], i) => {
    const body = new T.Group();
    const material = new T.MeshBasicMaterial({ color: palette([0xf4c65a, 0xf5ad73, 0xffecd0, 0xcbb3ef]), side: T.DoubleSide });
    const pair = [-1, 1].map((side) => {
      const joint = new T.Group();
      const wing = new T.Mesh(wings, material);
      wing.position.x = side * 0.07;
      wing.scale.set(1.12, 0.8, 1);
      joint.add(wing);
      body.add(joint);
      return joint;
    });
    scene.add(body);
    return { x, z, body, pair, phase: i * 1.9 };
  });
  return (time: number) => {
    for (const { x, z, body, pair, phase } of butterflies) {
      const s = time * 0.86 + phase;
      const xx = x + Math.cos(s) * 1.1, zz = z + Math.sin(s * 1.23) * 1.13;
      body.position.set(xx, terrainHeight(xx, zz) + 0.72 + Math.sin(s * 2) * 0.27, zz);
      body.rotation.set(-Math.PI / 2 + 0.31, 0, s + 0.9);
      const flap = Math.sin(time * 27 + phase) * 0.98;
      pair[0].rotation.y = flap;
      pair[1].rotation.y = -flap;
    }
  };
}
