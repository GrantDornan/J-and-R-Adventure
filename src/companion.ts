import * as T from 'three';
import { Character, CLIPS } from './characters';
import { canTravel, type Point } from './ground';
import { turnToward, type Player } from './movement';
import { DOG, PLAYER } from './tuning';
import { bridges, riverZ, type Interest, type OutdoorGround } from './world/landscape';

type Behavior = 'stay' | 'follow' | 'interest' | 'sniff' | 'catch up' | 'fly-by' | 'react';

export class Companion {
  behavior: Behavior = 'stay';
  private trail: Point[] = [];
  private speed = 0;
  private clock = 0;
  private interestAt: number = DOG.firstInterest;
  private flyAt: number = DOG.firstFlyBy;
  private reactAt = 4;
  private until = 0;
  private curiosity?: Interest;
  private flyTarget?: Point;
  private lastRouted = -1;
  private stuck = 0;

  constructor(readonly character: Character, private ground: OutdoorGround) {}

  reset(point: Point, heading: number) {
    this.trail = [];
    this.behavior = 'stay';
    this.speed = this.clock = this.stuck = 0;
    this.interestAt = DOG.firstInterest;
    this.flyAt = DOG.firstFlyBy;
    this.reactAt = 4;
    this.curiosity = undefined;
    this.place(point, heading);
    this.character.play(CLIPS.dog.idle, false, 1, 0.1, true);
  }

  private place(point: Point, heading: number) {
    const root = this.character.root;
    root.position.set(point.x, this.ground.surface(point.x, point.z), point.z);
    root.rotation.y = heading;
    this.character.placeShadow(root.position.y);
  }

  private clear(a: Point, b: Point) {
    return canTravel(this.ground, a, b, DOG.radius, 0.23);
  }

  private record(player: Player) {
    const point = player.character.root.position;
    const last = this.trail.at(-1);
    if (!player.grounded || !this.ground.safeSurface(point.x, point.z) || (last && gap(last, point) < 0.78)) return;
    // Large jumps between positions indicate a meadow return or water recovery.
    if (last && gap(last, point) > 10) this.trail = [];
    if (this.trail.length > 100) { this.trail.shift(); this.lastRouted--; }
    this.trail.push({ x: point.x, z: point.z });
  }

  private guide(from: Point, desired: Point, player: Point) {
    if (gap(from, desired) < 19 && this.clear(from, desired)) {
      this.lastRouted = -1;
      return desired;
    }
    for (let i = this.trail.length - 1; i > this.lastRouted; i--) {
      const point = this.trail[i];
      const d = gap(from, point);
      if (d > 16 || d < 0.33 || !this.clear(from, point)) continue;
      if (d < 0.62) this.lastRouted = i;
      return point;
    }
    const side = Math.sign(from.z - riverZ(from.x));
    if (side !== Math.sign(player.z - riverZ(player.x))) {
      const bridge = [...bridges].sort((a, b) => gap(a, from) + gap(a, player) - gap(b, from) - gap(b, player))[0];
      const here = { x: bridge.x, z: bridge.z + side * (bridge.halfLength + 0.7) };
      const across = { x: bridge.x, z: bridge.z - side * (bridge.halfLength + 0.7) };
      if (this.clear(from, across)) return across;
      if (this.clear(from, here)) return here;
    }
    this.lastRouted = -1;
    return desired;
  }

  update(player: Player, dt: number, camera: T.Camera) {
    this.clock += dt;
    this.record(player);
    const dog = this.character.root;
    const person = player.character.root;
    const from = dog.position, to = person.position;
    const distance = gap(from, to);
    const yaw = person.rotation.y;
    const direction = { x: Math.sin(yaw), z: Math.cos(yaw) };
    const side = { x: Math.cos(yaw), z: -Math.sin(yaw) };
    const usual = {
      x: to.x - direction.x * DOG.behind + side.x * DOG.side,
      z: to.z - direction.z * DOG.behind + side.z * DOG.side,
    };
    if (distance > DOG.abandonAt) this.behavior = 'catch up';
    else if (this.behavior === 'catch up' && distance < 3.3) this.behavior = 'follow';
    if ((this.behavior === 'sniff' || this.behavior === 'react' || this.behavior === 'fly-by') && this.clock >= this.until) this.behavior = 'follow';

    const ordinary = this.behavior === 'stay' || this.behavior === 'follow';
    if (ordinary && this.clock >= this.interestAt && player.speed < PLAYER.run * 0.7) {
      const point = this.ground.interests.find((item) => gap(item, to) < DOG.interestRange && gap(item, from) < 12 && this.clear(from, item));
      if (point) {
        this.behavior = 'interest';
        this.curiosity = point;
        this.interestAt = this.clock + DOG.interestCooldown;
      }
    }
    if (ordinary && this.behavior !== 'interest' && player.trickStarted && distance < 4.2 && this.clock >= this.reactAt) {
      this.behavior = 'react';
      this.until = this.clock + 1.85;
      this.reactAt = this.clock + 11;
      this.character.play(CLIPS.dog.react, true, 1, 0.17, true);
    }
    if (this.behavior === 'follow' && this.clock > this.flyAt && player.speed > 2.9 && distance < 4.6) {
      const aim = { x: to.x + direction.x * 8 + side.x * 2.05, z: to.z + direction.z * 8 + side.z * 2.05 };
      if (this.clear(from, aim)) {
        this.flyTarget = aim;
        this.behavior = 'fly-by';
        this.until = this.clock + 1.68;
        this.flyAt = this.clock + DOG.flyByCooldown;
      }
    }

    let target = usual;
    if (this.behavior === 'interest') {
      const point = this.curiosity!;
      if (gap(from, point) < 0.43) {
        this.behavior = 'sniff';
        this.until = this.clock + DOG.sniffSeconds;
        this.character.play(CLIPS.dog.investigate, true, 1.12, 0.17, true);
      }
      target = point;
    } else if (this.behavior === 'fly-by') target = this.flyTarget!;
    else if (this.behavior !== 'react' && this.behavior !== 'sniff') {
      if (this.behavior === 'stay' && (gap(from, usual) > DOG.start || distance > 2.7)) this.behavior = 'follow';
      if (this.behavior === 'follow' && gap(from, usual) < DOG.stop && player.speed < 0.22) this.behavior = 'stay';
      if (this.behavior !== 'stay') target = this.guide(from, usual, to);
    }

    const still = this.behavior === 'stay' || this.behavior === 'sniff' || this.behavior === 'react';
    const dx = target.x - from.x, dz = target.z - from.z, length = Math.hypot(dx, dz);
    const targetSpeed = this.behavior === 'fly-by' ? DOG.flyBySpeed
      : this.behavior === 'catch up' || length > 4.5 ? DOG.run
      : Math.min(DOG.run, Math.max(DOG.walk, player.speed * 1.03));
    this.speed = T.MathUtils.damp(this.speed, still || length < 0.13 ? 0 : targetSpeed, still ? 18 : 10, dt);
    let traveled = 0;
    if (!still && length > 0.05) {
      const move = Math.min(length, this.speed * dt);
      const x = from.x + dx / length * move, z = from.z + dz / length * move;
      if (!this.ground.blocked(x, z, from.y, DOG.radius, 0.23)) {
        dog.position.x = x;
        dog.position.z = z;
        dog.position.y = this.ground.surface(x, z);
        traveled = move;
      }
      dog.rotation.y = turnToward(dog.rotation.y, Math.atan2(dx, dz), DOG.turn, dt);
    } else if (this.behavior === 'react' || (this.behavior === 'stay' && this.clock % 6.5 < 1.1)) {
      dog.rotation.y = turnToward(dog.rotation.y, Math.atan2(to.x - from.x, to.z - from.z), 3, dt);
    } else if (this.behavior === 'sniff' && this.curiosity) {
      dog.rotation.y = turnToward(dog.rotation.y, Math.atan2(this.curiosity.x - from.x, this.curiosity.z - from.z), 4, dt);
    }
    if (this.behavior !== 'sniff' && this.behavior !== 'react') {
      const realSpeed = traveled / dt;
      if (realSpeed > 2.6) this.character.play(CLIPS.dog.run, false, T.MathUtils.clamp(realSpeed / 4.8, 0.75, 1.48));
      else if (realSpeed > 0.17) this.character.play(CLIPS.dog.walk, false, T.MathUtils.clamp(realSpeed / 1.65, 0.58, 1.37));
      else this.character.play(CLIPS.dog.idle);
    }

    this.stuck = !still && traveled < 0.002 && distance > 6 ? this.stuck + dt : Math.max(0, this.stuck - dt * 2);
    if (this.stuck > DOG.recoverySeconds || distance > 48) {
      const behind = [...this.trail].reverse().find((point) => {
        const d = gap(point, to);
        if (d < 2.7 || d > 10 || this.ground.blocked(point.x, point.z, this.ground.surface(point.x, point.z), DOG.radius, 0)) return false;
        const projected = new T.Vector3(point.x, this.ground.surface(point.x, point.z) + 0.4, point.z).project(camera);
        return Math.abs(projected.x) > 1.03 || Math.abs(projected.y) > 1.03 || projected.z > 1;
      });
      if (behind || this.stuck > DOG.recoverySeconds * 2) {
        const fallback = this.trail.findLast((point) => gap(point, to) > 2.7 && gap(point, to) < 10) ?? to;
        this.place(behind ?? fallback, yaw);
        this.stuck = 0;
        this.lastRouted = -1;
        this.behavior = 'follow';
      }
    }
    this.character.update(dt);
    this.character.placeShadow(dog.position.y);
  }
}

function gap(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}
