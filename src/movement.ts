import * as T from 'three';
import { Character, CLIPS } from './characters';
import type { Ground, Point } from './ground';
import type { Controls } from './input';
import { CAMERA, PLAYER } from './tuning';

export function turnToward(current: number, target: number, rate: number, dt: number) {
  const gap = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + gap * (1 - Math.exp(-rate * dt));
}

export class Player {
  private velocity = new T.Vector2();
  private vertical = 0;
  private buffer = 0;
  private grace = 0;
  private tricks: string[] = [];
  private lastTrick = '';
  grounded = true;
  doingTrick = false;
  trickStarted = false;
  speed = 0;
  footstep = false;
  private stride = 0;
  private safe = new T.Vector3();
  private wedgedFor = 0;

  constructor(readonly character: Character) {}

  reset(point: Point, y: number, heading: number) {
    this.character.root.position.set(point.x, y, point.z);
    this.character.root.rotation.y = heading;
    this.safe.copy(this.character.root.position);
    this.velocity.set(0, 0);
    this.vertical = this.buffer = this.grace = this.speed = this.stride = this.wedgedFor = 0;
    this.grounded = true;
    this.doingTrick = false;
    this.trickStarted = this.footstep = false;
    this.character.play(CLIPS.player.idle, false, 1, 0.1, true);
    this.character.placeShadow(y);
  }

  celebrate() {
    this.velocity.set(0, 0);
    this.buffer = this.grace = this.speed = this.stride = 0;
    this.doingTrick = this.trickStarted = this.footstep = false;
    this.character.play(CLIPS.player.celebration, true, 1, 0.13, true);
  }

  private nextTrick() {
    if (!this.tricks.length) {
      this.tricks = [...CLIPS.tricks];
      for (let i = this.tricks.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.tricks[i], this.tricks[j]] = [this.tricks[j], this.tricks[i]];
      }
      if (this.tricks.at(-1) === this.lastTrick) {
        const end = this.tricks.length - 1;
        [this.tricks[0], this.tricks[end]] = [this.tricks[end], this.tricks[0]];
      }
    }
    this.lastTrick = this.tricks.pop()!;
    return this.lastTrick;
  }

  update(controls: Controls, yaw: number, dt: number, ground: Ground) {
    const character = this.character;
    const root = character.root;
    const magnitude = Math.min(1, Math.hypot(controls.x, controls.z));
    const targetSpeed = controls.run ? PLAYER.run : PLAYER.walk;
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    const dx = controls.x * cos + controls.z * sin;
    const dz = controls.z * cos - controls.x * sin;
    this.velocity.x = T.MathUtils.damp(this.velocity.x, dx * targetSpeed, PLAYER.acceleration, dt);
    this.velocity.y = T.MathUtils.damp(this.velocity.y, dz * targetSpeed, PLAYER.acceleration, dt);
    if (magnitude > 0.05) root.rotation.y = turnToward(root.rotation.y, Math.atan2(dx, dz), PLAYER.turn, dt);
    this.buffer = controls.actions.has('jump') ? PLAYER.jumpBuffer : this.buffer - dt;
    this.grace = this.grounded ? PLAYER.coyoteTime : this.grace - dt;
    const wasGrounded = this.grounded;
    this.trickStarted = false;
    if (this.doingTrick && (magnitude > 0.06 || this.buffer > 0 || character.finished || !this.grounded)) this.doingTrick = false;
    if (!this.doingTrick && this.grounded && magnitude < 0.06 && this.buffer <= 0 && controls.actions.has('trick')) {
      this.doingTrick = this.trickStarted = true;
      this.velocity.set(0, 0);
      character.play(this.nextTrick(), true, 1, 0.15, true);
    }
    if (this.buffer > 0 && this.grace > 0) {
      this.buffer = this.grace = 0;
      this.grounded = false;
      this.vertical = PLAYER.jump;
      character.play(CLIPS.player.jump, true, 1.23, 0.08, true);
    }
    const originX = root.position.x, originZ = root.position.z;
    const step = this.grounded ? PLAYER.step : 0;
    function clear(x: number, z: number) {
      return !ground.blocked(x, z, root.position.y, PLAYER.radius, step, root.position);
    }
    const x = originX + this.velocity.x * dt;
    const z = originZ + this.velocity.y * dt;
    if (clear(x, z)) {
      root.position.x = x;
      root.position.z = z;
    } else if (clear(x, originZ)) {
      root.position.x = x;
    } else if (clear(originX, z)) {
      root.position.z = z;
    }
    this.speed = Math.hypot(root.position.x - originX, root.position.z - originZ) / dt;
    const surface = ground.surface(root.position.x, root.position.z);
    if (this.grounded && surface >= root.position.y - 0.15) root.position.y = surface;
    else {
      this.grounded = false;
      this.vertical -= PLAYER.gravity * dt;
      root.position.y += this.vertical * dt;
      if (root.position.y <= surface && this.vertical <= 0) {
        root.position.y = surface;
        this.vertical = 0;
        this.grounded = true;
      }
    }
    if (this.grounded) {
      const { x, y, z } = root.position;
      const blocked = ground.blocked(x, z, y, PLAYER.radius, 0);
      this.wedgedFor = blocked && magnitude > 0.06 && this.speed < 0.05 ? this.wedgedFor + dt : 0;
      if (ground.safeSurface?.(x, z) === false || this.wedgedFor >= 0.25) {
        root.position.copy(this.safe);
        this.velocity.set(0, 0);
        this.buffer = this.grace = this.speed = this.wedgedFor = 0;
      } else if (!blocked) this.safe.copy(root.position);
    } else this.wedgedFor = 0;
    this.footstep = this.grounded && !wasGrounded;
    if (this.grounded && this.speed > 0.2) {
      this.stride += this.speed * dt;
      const stepLength = this.speed > 2.5 ? 0.88 : 0.54;
      if (this.stride >= stepLength) {
        this.footstep = true;
        this.stride %= stepLength;
      }
    }
    if (!this.doingTrick) {
      if (!this.grounded) character.play(CLIPS.player.jump, true, 1.23, 0.1);
      else if (this.speed > 2.38) character.play(CLIPS.player.run, false, T.MathUtils.clamp(this.speed / 3.38, 0.78, 1.22), 0.12);
      else if (this.speed > 0.13) character.play(CLIPS.player.walk, false, T.MathUtils.clamp(this.speed / 1.6, 0.42, 1.27), 0.13);
      else character.play(CLIPS.player.idle, false, 1, 0.16);
    }
    character.update(dt);
    character.placeShadow(ground.surface(root.position.x, root.position.z));
  }
}

export class OrbitCamera {
  yaw = 0;
  private pitch: number = CAMERA.pitch;
  private distance: number = CAMERA.distance;
  private focus = new T.Vector3();
  private ideal = new T.Vector3();
  private sample = new T.Vector3();

  constructor(private camera: T.PerspectiveCamera) {}

  reset(position: T.Vector3, yaw = 0) {
    this.yaw = yaw;
    this.pitch = CAMERA.pitch;
    this.distance = CAMERA.distance;
    this.focus.copy(position).y += CAMERA.lookHeight;
  }

  input(controls: Controls, dt: number) {
    this.yaw -= controls.orbitX * CAMERA.orbit * dt + controls.dragX * CAMERA.drag;
    this.pitch = T.MathUtils.clamp(this.pitch + controls.orbitY * 1.28 * dt + controls.dragY * CAMERA.drag, -0.24, 1.10);
  }

  update(position: T.Vector3, dt: number, ground: Ground, trick: boolean) {
    this.sample.copy(position).y += CAMERA.lookHeight;
    this.focus.lerp(this.sample, 1 - Math.exp(-11 * dt));
    this.ideal.set(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
    const desired = CAMERA.distance + (trick ? 0.5 : 0);
    let allowed = desired;
    for (let distance = 0.75; distance < desired + 0.12; distance += 0.19) {
      this.sample.copy(this.focus).addScaledVector(this.ideal, distance);
      if (ground.blocked(this.sample.x, this.sample.z, this.sample.y - 0.19, 0.14, 0)) {
        allowed = Math.max(0.57, distance - 0.23);
        break;
      }
    }
    this.distance = allowed < this.distance ? allowed : T.MathUtils.damp(this.distance, allowed, 7, dt);
    this.camera.position.copy(this.focus).addScaledVector(this.ideal, this.distance);
    this.camera.lookAt(this.focus);
  }
}
