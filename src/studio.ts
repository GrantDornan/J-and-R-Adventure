import * as T from 'three';

export function buildStudio(scene: T.Scene) {
  const light = new T.HemisphereLight(0xffffff, 0x9fabc0, 2.05);
  const key = new T.DirectionalLight(0xfff5e8, 2.17);
  key.position.set(-3, 7, 5);
  key.target.position.set(0, 0, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.1, far: 18 });
  key.shadow.normalBias = 0.025;
  key.shadow.bias = -0.0002;
  key.shadow.radius = 3;
  const fill = new T.DirectionalLight(0xe6efff, 0.9);
  fill.position.set(4, 5, -5);
  const floor = new T.Mesh(new T.PlaneGeometry(100, 100), new T.MeshStandardMaterial({ color: 0xecedea, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.background = new T.Color(0xf7f8f3);
  scene.fog = new T.Fog(0xf7f8f3, 5, 20);
  scene.add(light, key, key.target, fill, floor);
}
