import * as T from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { specimens, type GemId } from './specimens';

type Layer = readonly [y: number, width: number, depth: number, offset?: number];
const regular = (sides: number) => Array.from({ length: sides }, (_, i) => {
  const angle = 2 * Math.PI * i / sides;
  return new T.Vector2(Math.cos(angle), Math.sin(angle));
});
const beveledRectangle = [
  [1, 0.62], [0.58, 1], [-0.58, 1], [-1, 0.62],
  [-1, -0.62], [-0.58, -1], [0.58, -1], [1, -0.62],
].map(([x, z]) => new T.Vector2(x, z));
const triangle = regular(3);
const roundedTriangle = triangle.flatMap((corner, i) => [
  corner.clone().lerp(triangle[(i + 2) % 3], 0.16),
  corner.clone().lerp(triangle[(i + 1) % 3], 0.16),
]);

function prism(outline: T.Vector2[], layers: Layer[]) {
  return new ConvexGeometry(layers.flatMap(([y, width, depth, offset = 0]) =>
    outline.map(({ x, y: z }) => new T.Vector3(x * width + offset, y, z * depth))));
}

function garnet() {
  // Six four-fold vertices and eight three-fold vertices form the twelve rhombs.
  const vertices = [new T.Vector3(2, 0, 0), new T.Vector3(-2, 0, 0),
    new T.Vector3(0, 2, 0), new T.Vector3(0, -2, 0),
    new T.Vector3(0, 0, 2), new T.Vector3(0, 0, -2)];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) vertices.push(new T.Vector3(x, y, z));
  return new ConvexGeometry(vertices).scale(0.18, 0.18, 0.18);
}

function trapezohedron() {
  // The polar dual of a rhombicuboctahedron has 24 kite-shaped faces.
  const root = Math.SQRT2;
  const vertices = [];
  for (const sign of [-1, 1]) for (let axis = 0; axis < 3; axis++) {
    vertices.push(new T.Vector3().setComponent(axis, sign / (1 + root)));
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    vertices.push(new T.Vector3(a, b, 0).divideScalar(2 + root),
      new T.Vector3(a, 0, b).divideScalar(2 + root), new T.Vector3(0, a, b).divideScalar(2 + root));
    for (const c of [-1, 1]) vertices.push(new T.Vector3(a, b, c).divideScalar(3 + root));
  }
  return new ConvexGeometry(vertices);
}

export function specimenModel(id: GemId) {
  const body = new T.Group();
  const { color, form } = specimens[id];
  const baseColor = new T.Color(color);
  function add(geometry: T.BufferGeometry, shade = 1, x = 0, y = 0, z = 0) {
    const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({
      color: baseColor.clone().multiplyScalar(shade), roughness: form === 'botryoidal' ? 0.55 : 0.28,
      metalness: 0.03, flatShading: form !== 'botryoidal', emissive: baseColor, emissiveIntensity: 0.065,
    }));
    mesh.position.set(x, y, z);
    body.add(mesh);
    return mesh;
  }

  switch (form) {
    case 'quartz-points': {
      const points = prism(regular(6), [[0, 0.21, 0.21], [0.49, 0.21, 0.21], [0.74, 0.015, 0.015, 0.025]]);
      add(points);
      add(points, 0.68, -0.24, -0.08, 0.12).scale.setScalar(0.72);
      add(points, 1.19, 0.21, -0.035, 0.055).scale.setScalar(0.61);
      body.children[1].rotation.z = 0.28;
      body.children[2].rotation.z = -0.27;
      break;
    }
    case 'flat-hexagonal-prism': {
      const prismShape = new T.CylinderGeometry(0.21, 0.21, 0.86, 6);
      add(prismShape, 1, 0, 0.43).rotation.y = 0.18;
      add(prismShape, 0.72, 0.22, 0.18, 0.095).scale.set(0.57, 0.5, 0.57);
      break;
    }
    case 'rhombic-dodecahedron':
      add(garnet()).rotation.set(0.23, 0.2, 0.13);
      break;
    case 'wedge-prism':
      add(prism(beveledRectangle, [[0, 0.18, 0.135, -0.06], [0.12, 0.32, 0.23],
        [0.39, 0.27, 0.21], [0.58, 0.11, 0.13, 0.1]])).rotation.y = 0.28;
      break;
    case 'grooved-trigonal-prism': {
      add(prism(roundedTriangle, [[0, 0.255, 0.255], [0.79, 0.255, 0.255], [0.85, 0.215, 0.215]]));
      const channels: number[] = [];
      for (let i = 0; i < roundedTriangle.length; i++) {
        const a = roundedTriangle[i], b = roundedTriangle[(i + 1) % roundedTriangle.length];
        for (const blend of [0.24, 0.5, 0.76]) {
          const point = a.clone().lerp(b, blend).multiplyScalar(0.256);
          channels.push(point.x, 0.07, point.y, point.x, 0.77, point.y);
        }
      }
      const grooves = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(channels, 3));
      body.add(new T.LineSegments(grooves, new T.LineBasicMaterial({ color: baseColor.clone().multiplyScalar(0.48) })));
      body.rotation.z = 0.13;
      break;
    }
    case 'slanted-prism':
      add(prism(beveledRectangle, [[0, 0.22, 0.20], [0.57, 0.25, 0.22], [0.79, 0.075, 0.12, -0.055]]));
      add(prism(beveledRectangle, [[0, 0.12, 0.09], [0.33, 0.13, 0.1], [0.45, 0.05, 0.05]]), 0.7, 0.24, 0.02, 0.1);
      break;
    case 'hexagonal-barrel':
      add(prism(regular(6), [[0, 0.22, 0.22], [0.14, 0.29, 0.29], [0.32, 0.33, 0.33],
        [0.55, 0.30, 0.30], [0.69, 0.21, 0.21]])).rotation.set(0.03, -0.26, -0.19);
      break;
    case 'octahedron':
      add(new T.OctahedronGeometry(0.45)).rotation.set(0.2, -0.23, 0.13);
      break;
    case 'flattened-prism': {
      const blade = prism(beveledRectangle, [[0, 0.23, 0.115, -0.04], [0.63, 0.26, 0.12], [0.89, 0.09, 0.075, 0.13]]);
      add(blade).rotation.y = 0.24;
      add(blade, 0.59, 0.24, -0.01, 0.08).scale.set(0.56, 0.63, 0.63);
      break;
    }
    case 'cyclic-twin': {
      const plate = prism(beveledRectangle, [[0, 0.25, 0.095], [0.105, 0.39, 0.15],
        [0.21, 0.37, 0.14], [0.27, 0.24, 0.09]]);
      for (const [angle, shade] of [[0, 0.91], [Math.PI / 3, 1.14], [2 * Math.PI / 3, 0.72]]) {
        add(plate, shade).rotation.y = angle;
      }
      body.rotation.x = 0.46;
      break;
    }
    case 'botryoidal': {
      const round = new T.SphereGeometry(1, 18, 12);
      for (const [x, y, z, size, shade] of [
        [-0.17, 0.2, 0.04, 0.24, 1.04], [0.12, 0.27, -0.09, 0.28, 0.7],
        [0.24, 0.12, 0.14, 0.19, 0.88], [-0.08, 0.13, 0.24, 0.19, 0.72],
        [-0.30, 0.15, -0.11, 0.14, 0.79], [0.37, 0.12, -0.13, 0.12, 1.09],
      ]) add(round, shade, x, y, z).scale.setScalar(size);
      break;
    }
    case 'cube-cluster': {
      const cube = new T.BoxGeometry(1, 1, 1);
      add(cube, 1, -0.08, 0.24).scale.setScalar(0.48);
      const smaller = add(cube, 0.71, 0.24, 0.18, 0.12);
      smaller.rotation.y = 0.45;
      smaller.scale.setScalar(0.32);
      add(cube, 0.86, 0.08, 0.54, -0.075).scale.setScalar(0.25);
      break;
    }
    case 'hexagonal-column': {
      const column = new T.CylinderGeometry(0.29, 0.29, 0.56, 6);
      add(column, 1, 0, 0.28).rotation.set(0.09, 0.24, -0.2);
      add(column, 0.63, 0.23, 0.16, 0.07).scale.set(0.64, 0.53, 0.64);
      break;
    }
    case 'garnet-trapezohedron':
      add(trapezohedron()).rotation.set(0.31, 0.18, -0.12);
      break;
    case 'rhombohedron': {
      const edgeA = new T.Vector3(0.53, 0, 0);
      const edgeB = new T.Vector3(0.265, 0, Math.sqrt(3) * 0.265);
      const edgeC = new T.Vector3(0.265, Math.sqrt(2 / 3) * 0.53, 0.265 / Math.sqrt(3));
      const points = [];
      for (const a of [0, 1]) for (const b of [0, 1]) for (const c of [0, 1]) {
        points.push(edgeA.clone().multiplyScalar(a).addScaledVector(edgeB, b).addScaledVector(edgeC, c));
      }
      add(new ConvexGeometry(points)).rotation.set(0, 0.48, -0.12);
      break;
    }
    case 'needle-spray': {
      const needle = prism(regular(4), [[0, 0.065, 0.065], [0.7, 0.055, 0.055], [0.81, 0.027, 0.01]]);
      for (let i = 0; i < 14; i++) {
        const angle = i * 2.39996;
        const distance = 0.015 + i * 0.009;
        const sprig = add(needle, 0.67 + (i % 4) * 0.12, Math.cos(angle) * distance, 0, Math.sin(angle) * distance);
        sprig.rotation.set(Math.sin(angle) * distance * 7, angle, Math.cos(angle) * distance * 7);
        sprig.scale.setScalar(0.66 + (i % 5) * 0.095);
      }
      break;
    }
  }

  const box = new T.Box3().setFromObject(body);
  const center = box.getCenter(new T.Vector3());
  const size = box.getSize(new T.Vector3());
  const scale = 0.80 / Math.max(size.x, size.y, size.z);
  const model = new T.Group();
  // Scale the parent so tilted crystals stay centered on the ground.
  const centered = new T.Group();
  centered.position.set(-center.x, -box.min.y, -center.z);
  centered.add(body);
  model.scale.setScalar(scale);
  model.add(centered);
  return model;
}

export function specimenPortraits(renderer: T.WebGLRenderer, models: ReadonlyMap<GemId, T.Group>) {
  const size = 192;
  const target = new T.WebGLRenderTarget(size, size, { colorSpace: T.SRGBColorSpace });
  const previousTarget = renderer.getRenderTarget();
  const previousColor = renderer.getClearColor(new T.Color());
  const previousAlpha = renderer.getClearAlpha();
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-0.58, 0.58, 0.58, -0.58, 0.1, 12);
  const key = new T.DirectionalLight(0xfff4e5, 2.3);
  key.position.set(-2, 4, 3);
  const fill = new T.DirectionalLight(0xc7e4ff, 1.3);
  fill.position.set(2, 1, -3);
  scene.add(new T.HemisphereLight(0xfffbf1, 0x978b97, 1.4), key, fill);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d')!;
  const image = context.createImageData(size, size);
  const pixels = new Uint8Array(size * size * 4);
  const previews = new Map<GemId, string>();
  try {
    renderer.setRenderTarget(target);
    renderer.setClearColor(0x000000, 0);
    for (const [id, model] of models) {
      const preview = model.clone();
      preview.position.set(0, 0, 0);
      preview.rotation.y = 0;
      scene.add(preview);
      const center = new T.Box3().setFromObject(preview).getCenter(new T.Vector3());
      camera.position.copy(center).add(new T.Vector3(2.6, 1.85, 3.8));
      camera.lookAt(center);
      renderer.render(scene, camera);
      renderer.readRenderTargetPixels(target, 0, 0, size, size, pixels);
      for (let row = 0; row < size; row++) {
        const start = row * size * 4;
        image.data.set(pixels.subarray(start, start + size * 4), (size - row - 1) * size * 4);
      }
      context.putImageData(image, 0, 0);
      previews.set(id, canvas.toDataURL());
      scene.remove(preview);
    }
  } finally {
    renderer.setRenderTarget(previousTarget);
    renderer.setClearColor(previousColor, previousAlpha);
    target.dispose();
  }
  return previews;
}
