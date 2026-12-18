import * as T from 'three';

const sphere = new T.SphereGeometry(1, 16, 12);
const material = (color: number) => new T.MeshStandardMaterial({ color, roughness: 0.65 });
const black = material(0x132b35);
const pearl = material(0xfbf3db);

function oval(parent: T.Group, paint: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
  const mesh = new T.Mesh(sphere, paint);
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  parent.add(mesh);
  return mesh;
}

function finGeometry() {
  const shape = new T.Shape();
  shape.moveTo(-0.31, 0);
  shape.bezierCurveTo(-0.43, 0.13, -0.43, 0.42, -0.59, 0.61);
  shape.bezierCurveTo(-0.36, 0.57, -0.14, 0.37, 0.31, 0.02);
  shape.quadraticCurveTo(0.03, -0.09, -0.31, 0);
  return new T.ExtrudeGeometry(shape, {
    depth: 0.027, bevelThickness: 0.029, bevelSize: 0.024, bevelSegments: 2, curveSegments: 9,
  }).translate(0, 0, -0.0135);
}

const fin = finGeometry();

function flukes(parent: T.Group, paint: T.Material, x: number, y: number, size: number, roll = 0) {
  const pivot = new T.Group();
  pivot.position.set(x, y, 0);
  pivot.rotation.z = roll;
  parent.add(pivot);
  for (const sign of [-1, 1]) {
    const half = new T.Mesh(fin, paint);
    half.rotation.x = sign * Math.PI / 2;
    half.scale.setScalar(size);
    pivot.add(half);
  }
  return pivot;
}

export function dolphin(color: number) {
  const root = new T.Group();
  const back = material(color);
  const gray = material(0xbce3e8);
  oval(root, back, 0.15, 0.03, 0, 0.89, 0.36, 0.38);
  oval(root, gray, 0.22, -0.15, 0, 0.78, 0.21, 0.32);
  oval(root, back, 0.79, 0.03, 0, 0.47, 0.30, 0.30);
  oval(root, back, 1.18, -0.10, 0, 0.41, 0.10, 0.17);
  oval(root, gray, 1.13, -0.18, 0, 0.36, 0.067, 0.135);
  const dorsal = new T.Mesh(fin, back);
  dorsal.position.set(-0.16, 0.29, 0);
  root.add(dorsal);
  for (const sign of [-1, 1]) {
    oval(root, black, 0.92, 0.04, sign * 0.278, 0.069, 0.061, 0.032);
    oval(root, pearl, 0.943, 0.063, sign * 0.3, 0.019, 0.018, 0.013);
    const flipper = new T.Mesh(fin, back);
    flipper.position.set(0.18, -0.17, sign * 0.24);
    flipper.rotation.x = sign * 1.83;
    flipper.scale.setScalar(0.82);
    root.add(flipper);
  }
  const tail = new T.Group();
  tail.position.set(-0.56, -0.03, 0);
  oval(tail, back, -0.26, -0.018, 0, 0.55, 0.15, 0.17);
  flukes(tail, back, -0.64, 0, 1.19);
  root.add(tail);
  return { root, pose: (time: number) => { tail.rotation.z = Math.sin(time * 12) * 0.31; } };
}

export function mermaid(skinColor: number, hairColor: number, tailColor: number, shirtColor: number) {
  const root = new T.Group();
  const skin = material(skinColor), hair = material(hairColor), scales = material(tailColor), shirt = material(shirtColor);
  oval(root, shirt, 0, 0.43, 0, 0.29, 0.42, 0.18);
  oval(root, shirt, 0, 0.73, 0, 0.40, 0.18, 0.21);
  oval(root, skin, 0, 0.87, 0, 0.125, 0.20, 0.123);
  oval(root, hair, 0, 1.18, -0.13, 0.36, 0.42, 0.29);
  oval(root, skin, 0, 1.18, 0.063, 0.28, 0.32, 0.224);
  oval(root, hair, -0.083, 1.415, 0.081, 0.29, 0.13, 0.19).rotation.z = 0.26;
  for (const side of [-1, 1]) {
    oval(root, hair, side * 0.287, 1, -0.11, 0.135, 0.40, 0.15).rotation.z = side * 0.22;
    oval(root, black, side * 0.109, 1.22, 0.273, 0.031, 0.042, 0.018);
  }
  oval(root, material(0x98434b), 0, 1.09, 0.284, 0.067, 0.027, 0.021);
  oval(root, pearl, 0.25, 1.38, 0.196, 0.064, 0.056, 0.032);

  const arms = [-1, 1].map((side) => {
    const arm = new T.Group();
    arm.position.set(side * 0.30, 0.73, 0);
    oval(arm, skin, side * 0.23, 0, 0.04, 0.31, 0.084, 0.086);
    oval(arm, skin, side * 0.5, 0.035, 0.065, 0.112, 0.079, 0.081);
    root.add(arm);
    return arm;
  });
  const tail = new T.Group();
  oval(tail, scales, 0, -0.16, 0, 0.31, 0.50, 0.26);
  oval(tail, scales, 0, -0.58, 0.083, 0.19, 0.47, 0.19).rotation.x = -0.22;
  const fins = flukes(tail, scales, 0, -0.96, 0.77, Math.PI / 2);
  fins.position.z = 0.16;
  root.add(tail);
  return { root, pose(time: number) {
    arms[0].rotation.z = -0.83 - 0.48 * Math.sin(time * 7.2);
    arms[1].rotation.z = 0.85 + 0.42 * Math.cos(time * 7.2);
    tail.rotation.x = 0.55 * Math.sin(time * 7.5);
  } };
}
