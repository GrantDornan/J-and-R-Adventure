import type * as T from 'three';
import type { Ground } from '../ground';
import { TrailGuide } from '../world/trail-guide';
import { dock } from '../world/landscape';

export const pierTip = { x: dock.x + dock.halfX - 1.65, z: dock.z };
const pierWalk = [{ x: 68, z: -42 }, { x: 72, z: -36 }, { x: 75, z: dock.z }, pierTip];
export function onPier(position: T.Vector3) {
  return Math.abs(position.x - dock.x) < dock.halfX && Math.abs(position.z - dock.z) < dock.halfZ
    && Math.abs(position.y - dock.top) < 0.2;
}

export function atPierTip(position: T.Vector3) {
  return onPier(position) && position.x > pierTip.x - 1.2;
}

export class PierGuide extends TrailGuide {
  constructor(scene: T.Scene, ground: Ground) {
    super(scene, ground, pierWalk, pierTip, dock.top);
  }

  direction(position: T.Vector3, yaw: number, time: number) {
    const direction = super.direction(position, yaw, time);
    const nearEntrance = Math.hypot(position.x - pierWalk[2].x, position.z - pierWalk[2].z) < 5;
    return { ...direction, onPier: onPier(position) || (nearEntrance && direction.finalLeg) };
  }
}
