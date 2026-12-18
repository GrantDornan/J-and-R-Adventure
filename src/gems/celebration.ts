import * as T from 'three';
import { CLIPS } from '../characters';
import type { Companion } from '../companion';
import type { Ground } from '../ground';
import { turnToward, type Player } from '../movement';

export class GemCelebration {
  readonly camera: T.PerspectiveCamera;
  private readonly heading: number;
  private readonly approach = new T.Vector3();
  private readonly focus = new T.Vector3();
  private readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private elapsed = 0;

  constructor(private readonly player: Player, private readonly companion: Companion,
    private readonly gameplayCamera: T.PerspectiveCamera, private readonly ground: Ground) {
    this.camera = gameplayCamera.clone();
    const root = player.character.root;
    this.heading = root.rotation.y;
    this.approach.copy(gameplayCamera.position).sub(root.position).setY(0).normalize();
    if (!this.approach.lengthSq()) this.approach.set(Math.sin(this.heading), 0, Math.cos(this.heading));
    this.focus.copy(root.position).y += 1;
    player.celebrate();
    companion.celebrateWhenClose();
  }

  get finished() { return this.elapsed >= 1.95; }

  settle() { this.player.character.play(CLIPS.player.idle); }

  close() {
    this.settle();
    this.player.character.root.rotation.y = this.heading;
  }

  update(dt: number) {
    this.elapsed += dt;
    const josephine = this.player.character;
    const position = josephine.root.position;
    const ramona = this.companion.character.root.position;
    if (this.camera.aspect !== this.gameplayCamera.aspect) {
      this.camera.aspect = this.gameplayCamera.aspect;
      this.camera.fov = this.gameplayCamera.aspect < 0.9 ? Math.max(58,
        T.MathUtils.radToDeg(2 * Math.atan(Math.tan(T.MathUtils.degToRad(36 / 2)) / this.camera.aspect))) : 52;
      this.camera.updateProjectionMatrix();
    }
    if (!this.reducedMotion) {
      const focus = position.clone();
      const offset = ramona.clone().sub(position);
      const gap = Math.hypot(offset.x, offset.z);
      const together = gap > 0.2 && gap < 3.7 && Math.abs(offset.y) < 0.85;
      const facing = this.approach.clone();
      let distance = 3.8;
      if (together) {
        focus.lerp(ramona, 0.43);
        const tangent = new T.Vector3(offset.z, 0, -offset.x).normalize();
        if (tangent.dot(facing) < 0) tangent.negate();
        facing.lerp(tangent, 0.7).normalize();
        const horizontalScale = Math.tan(T.MathUtils.degToRad(this.camera.fov / 2)) * this.camera.aspect;
        distance = Math.max(distance, (gap * 0.63 + 0.47) / horizontalScale);
      }
      focus.y += 0.83;
      const viewpoint = focus.clone().addScaledVector(facing, distance);
      viewpoint.y += 1.25;
      const blend = 1 - Math.exp(-8 * dt);
      const eased = this.camera.position.clone().lerp(viewpoint, blend);
      if (this.clearView(focus, viewpoint) && this.clearView(focus, eased)) {
        this.camera.position.copy(eased);
        this.focus.lerp(focus, blend);
      }
      this.camera.lookAt(this.focus);
    }
    const heading = Math.atan2(this.camera.position.x - position.x, this.camera.position.z - position.z);
    josephine.root.rotation.y = turnToward(josephine.root.rotation.y, heading, 9, dt);
    josephine.update(dt);
    josephine.placeShadow(this.ground.surface(position.x, position.z));
    this.companion.update(this.player, dt, this.camera);
  }

  private clearView(focus: T.Vector3, view: T.Vector3) {
    const count = Math.max(1, Math.ceil(focus.distanceTo(view) / 0.24));
    for (let step = 1; step <= count; step++) {
      const t = step / count;
      const x = T.MathUtils.lerp(focus.x, view.x, t);
      const y = T.MathUtils.lerp(focus.y, view.y, t);
      const z = T.MathUtils.lerp(focus.z, view.z, t);
      if (this.ground.blocked(x, z, y - 0.12, 0.12, 0)) return false;
    }
    return true;
  }
}
