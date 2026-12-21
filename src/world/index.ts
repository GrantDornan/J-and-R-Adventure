import * as T from 'three';
import { buildAtmosphere, buildWater } from './atmosphere';
import { createGround, LAKE, MEADOW, riverZ, SUMMIT, terrain } from './landscape';
import { buildScenery } from './scenery';

export function createWorld() {
  const scene = new T.Scene();
  const ground = createGround();
  scene.add(terrain());
  const atmosphere = buildAtmosphere(scene);
  const water = buildWater(scene);
  const scenery = buildScenery(scene, ground);
  return {
    scene, ground, dusk: atmosphere.dusk,
    update(time: number, focus: T.Vector3, camera: T.Camera) {
      atmosphere.update(time, focus, camera);
      water(time);
      scenery(time);
    },
  };
}

export function placeName(x: number, z: number) {
  if (Math.hypot(x - SUMMIT.x, z - SUMMIT.z) < 21) return 'Pinecrest Lookout';
  if (z < -91 && x < 71) return 'Pinecrest Mountain';
  if (x > 61 && Math.hypot((x - LAKE.x) * 0.91, (z - LAKE.z) * 0.76) < 61) return 'Willow Lake';
  if (Math.abs(z - riverZ(x)) < 11) return 'Fernwater River';
  if (z < -12) return 'Fernwood Trail';
  return 'Wildflower Meadow';
}
export { MEADOW };
