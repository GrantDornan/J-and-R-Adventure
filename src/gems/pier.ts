import * as T from 'three';
import { canTravel, type Ground, type Point } from '../ground';
import { findDetour } from '../navigation';
import { PLAYER } from '../tuning';
import { dock, mainRoute } from '../world/landscape';

export const pierTip = { x: dock.x + dock.halfX - 1.65, z: dock.z };
const pierWalk = [{ x: 68, z: -42 }, { x: 72, z: -36 }, { x: 75, z: dock.z }, pierTip];
const loop = mainRoute.slice(0, -1);
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const nearest = (point: Point) => loop.reduce((best, next, i) =>
  distance(point, next) < distance(point, loop[best]) ? i : best, 0);
const junction = nearest(pierWalk[0]);

export function onPier(position: T.Vector3) {
  return Math.abs(position.x - dock.x) < dock.halfX && Math.abs(position.z - dock.z) < dock.halfZ
    && Math.abs(position.y - dock.top) < 0.2;
}

export function atPierTip(position: T.Vector3) {
  return onPier(position) && position.x > pierTip.x - 1.2;
}

export class PierGuide {
  private readonly marker = new T.Mesh(new T.OctahedronGeometry(0.36), new T.MeshBasicMaterial({ color: 0xffd180 }));
  private target: Point = pierTip;
  private nextUpdate = 0;

  constructor(scene: T.Scene, private readonly ground: Ground) {
    this.marker.position.set(pierTip.x, dock.top + 1.6, pierTip.z);
    this.marker.visible = false;
    scene.add(this.marker);
  }

  hide() {
    this.marker.visible = false;
    this.nextUpdate = 0;
  }

  direction(position: T.Vector3, yaw: number, time: number) {
    if (time >= this.nextUpdate) {
      this.target = this.waypoint(position);
      this.nextUpdate = time + 0.22;
    }
    this.marker.visible = true;
    this.marker.position.y = dock.top + 1.7 + Math.sin(time * 2.5) * 0.18;
    this.marker.rotation.y = time * 0.8;
    const bearing = Math.atan2(this.target.x - position.x, position.z - this.target.z) + yaw;
    return { bearing, onPier: onPier(position) || (distance(position, pierWalk[2]) < 5 && this.target === pierTip) };
  }

  private waypoint(position: T.Vector3) {
    const clear = (a: Point, b: Point) => canTravel(this.ground, a, b, PLAYER.radius + 0.12, PLAYER.step);
    const reachable = (point: Point) => clear(position, point);
    const detourTo = (point: Point) => findDetour(position, [{ point, penalty: 0 }], clear)[0] ?? point;
    for (let i = pierWalk.length - 1; i >= 0; i--) {
      const point = pierWalk[i];
      if (distance(position, point) > 1 && distance(position, point) < 15 && reachable(point)) return point;
    }
    const current = nearest(position);
    if (distance(position, loop[current]) > 6) return reachable(loop[current]) ? loop[current] : detourTo(loop[current]);
    const forward = (junction - current + loop.length) % loop.length;
    const step = forward <= loop.length / 2 ? 1 : -1;
    const remaining = Math.min(forward, loop.length - forward);
    for (let lookahead = Math.min(5, remaining); lookahead >= 1; lookahead--) {
      const next = loop[(current + step * lookahead + loop.length) % loop.length];
      if (reachable(next)) return next;
    }
    return detourTo(remaining ? loop[(current + step + loop.length) % loop.length] : pierWalk[1]);
  }
}
