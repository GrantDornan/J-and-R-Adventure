import * as T from 'three';
import { CLIPS } from '../characters';
import type { Companion } from '../companion';
import type { Ground } from '../ground';
import { turnToward, type Player } from '../movement';
import { dock, WATER } from '../world/landscape';
import { dolphin, mermaid } from './lake-performers';
import { pierTip } from './pier';

const duration = 20.6;
const castLanes = [
  // Start x/z, travel x/z, leap height, and entrance beat times in seconds.
  { x: 94, z: -38.5, dx: 7.4, dz: 1.6, height: 4.5, starts: [0.8, 8, 13.4, 16.9] },
  { x: 95, z: -33.3, dx: 8.3, dz: 2.6, height: 5.2, starts: [1.35, 8, 16.9] },
  { x: 98, z: -28.5, dx: 7.9, dz: 2.1, height: 4.9, starts: [1.9, 8, 16.9] },
  { x: 103.5, z: -36, dx: -7.3, dz: 3.2, height: 4.1, starts: [4.25, 10.6, 17.25] },
  { x: 105.5, z: -27, dx: -7.5, dz: -1.5, height: 4.45, starts: [4.75, 10.6, 13.75, 17.25] },
  { x: 94, z: -29.5, dx: 2.0, dz: 0.3, height: 3.05, starts: [3.4, 7.85, 16.8] },
  { x: 96.2, z: -24.7, dx: 1.9, dz: 0.4, height: 3.5, starts: [4.0, 7.85, 12.75, 16.8] },
  { x: 98.5, z: -20.1, dx: 1.9, dz: 0.1, height: 3.26, starts: [4.6, 7.85, 16.8] },
] as const;

const dance = [CLIPS.player.celebration, 'jumping_jacks', 'FunnyDancing_01', 'Cardio_Dance', CLIPS.player.intro];
const ringGeometry = new T.RingGeometry(0.83, 1, 36).rotateX(-Math.PI / 2);

function splash(root: T.Group) {
  const ripple = new T.Mesh(ringGeometry, new T.MeshBasicMaterial({
    color: 0xe8fffa, transparent: true, opacity: 0.8, depthWrite: false, side: T.DoubleSide,
  }));
  const particles = new T.Float32BufferAttribute(new Float32Array(45), 3).setUsage(T.DynamicDrawUsage);
  const spray = new T.Points(new T.BufferGeometry().setAttribute('position', particles), new T.PointsMaterial({
    size: 0.21, color: 0xf1fcfc, transparent: true, depthWrite: false,
  }));
  ripple.renderOrder = spray.renderOrder = 3;
  spray.frustumCulled = false;
  root.add(ripple, spray);

  return {
    update(time: number, x: number, z: number) {
      const active = time >= 0 && time < 0.7;
      ripple.visible = spray.visible = active;
      if (!active) return;
      ripple.position.set(x, WATER + 0.042, z);
      ripple.scale.setScalar(0.32 + time * 2.4);
      ripple.material.opacity = 0.62 * (1 - time / 0.7);
      spray.material.opacity = 1 - time / 0.7;
      for (let i = 0; i < particles.count; i++) {
        const angle = i * 2.39996;
        const spread = time * (1.25 + i % 4 * 0.35);
        const y = WATER + Math.max(0.035, time * (3 + i % 5 * 0.33) - time ** 2 * 6);
        particles.setXYZ(i, x + Math.cos(angle) * spread, y, z + Math.sin(angle) * spread);
      }
      particles.needsUpdate = true;
    },
  };
}

export class LakeFinale {
  readonly camera: T.PerspectiveCamera;
  private readonly stage = new T.Group();
  private readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private readonly arrival: T.Vector3;
  private readonly heading: number;
  private readonly cast;
  elapsed = 0;

  constructor(scene: T.Scene, private readonly player: Player, private readonly companion: Companion,
    private readonly ground: Ground, private readonly gameplayCamera: T.PerspectiveCamera) {
    this.camera = gameplayCamera.clone();
    this.arrival = player.character.root.position.clone();
    this.heading = player.character.root.rotation.y;
    this.cast = [dolphin(0x558da8), dolphin(0x477d9e), dolphin(0x719db4), dolphin(0x529a9e), dolphin(0x637bb5),
      mermaid(0x99563d, 0x302126, 0x0cbe9f, 0xf5a740), mermaid(0xf0bb8c, 0x80442d, 0xb76ce3, 0x7b69d4),
      mermaid(0xc98758, 0x49302b, 0xf17e91, 0x399ec2)].map((actor, i) => {
      actor.root.name = i < 5 ? `Dolphin ${i + 1}` : `Mermaid ${i - 4}`;
      this.stage.add(actor.root);
      return { ...actor, lane: castLanes[i], isDolphin: i < 5, spray: splash(this.stage) };
    });
    this.stage.name = 'Willow Lake cast';
    scene.add(this.stage);
    player.reset({ x: pierTip.x - 0.04, z: dock.z - 0.5 }, dock.top, 1.05);
    companion.reset({ x: pierTip.x - 1.1, z: dock.z + 0.67 }, 1.8);
    this.update(0);
  }

  get finished() { return this.elapsed >= duration; }

  update(dt: number) {
    this.elapsed = Math.min(duration, this.elapsed + dt);
    const time = this.elapsed;
    const phase = Math.min(dance.length - 1, Math.floor(time / 4));
    const josephine = this.player.character;
    josephine.play(dance[phase], false, phase === 0 ? 0.92 : 1.04, 0.22);
    josephine.root.rotation.y = turnToward(josephine.root.rotation.y, phase % 2 ? -0.9 : 1.12, 2.6, dt);
    josephine.update(dt);
    josephine.placeShadow(dock.top);

    const ramona = this.companion.character;
    const parade = phase === 1 || phase === 3;
    const step = (time % 4) * Math.PI / 2;
    ramona.root.position.set(pierTip.x - 1.12 + (parade ? Math.sin(step) * 0.51 : 0),
      dock.top + (parade ? Math.max(0, Math.sin(step * 4)) * 0.25 : 0),
      dock.z + 0.71 + (parade ? (Math.cos(step) - 1) * 0.27 : 0));
    ramona.play(parade ? CLIPS.dog.run : CLIPS.dog.react, false, parade ? 0.82 : 1.22, 0.21);
    const dogHeading = parade ? Math.atan2(Math.cos(step) * 0.51, -Math.sin(step) * 0.27) : 2.2;
    ramona.root.rotation.y = turnToward(ramona.root.rotation.y, dogHeading, 7, dt);
    ramona.update(dt);
    ramona.placeShadow(dock.top);

    for (const actor of this.cast) {
      const { lane, root, isDolphin } = actor;
      const jumpLength = isDolphin ? 2.0 : 2.4;
      const start = [...lane.starts].reverse().find((cue) => cue <= time);
      const since = start === undefined ? -1 : time - start;
      root.visible = since >= 0 && since < jumpLength;
      const progress = T.MathUtils.clamp(since / jumpLength, 0, 1);
      const arc = Math.sin(Math.PI * progress);
      if (root.visible) {
        root.position.set(lane.x + lane.dx * progress, WATER - (isDolphin ? 1.38 : 1.66) + lane.height * arc, lane.z + lane.dz * progress);
        if (isDolphin) {
          root.rotation.set(0, Math.atan2(-lane.dz, lane.dx), Math.atan2(lane.height * Math.PI * Math.cos(Math.PI * progress),
            Math.hypot(lane.dx, lane.dz)), 'YXZ');
        } else {
          root.rotation.y = -2.2 + Math.sin(progress * Math.PI * 2) * 0.48;
          root.rotation.z = Math.sin(progress * 2 * Math.PI) * 0.27;
        }
        actor.pose(since);
      }
      const landing = since > jumpLength - 0.25;
      actor.spray.update(landing ? since - jumpLength + 0.25 : since - 0.15,
        lane.x + (landing ? lane.dx : 0), lane.z + (landing ? lane.dz : 0));
    }

    const aspect = this.gameplayCamera.aspect;
    const narrow = aspect < 0.9;
    const move = this.reducedMotion ? 0 : T.MathUtils.smoothstep(time, 0, duration);
    this.camera.aspect = aspect;
    this.camera.fov = narrow ? Math.max(55, T.MathUtils.radToDeg(2 * Math.atan(0.42 / aspect))) : 51;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(narrow ? 75.6 + move * 0.8 : 78.8 + move * 1.2,
      narrow ? 6.6 : 5.0 + move * 0.66, narrow ? -38.1 - move * 0.45 : -42.4 + move * 0.8);
    this.camera.lookAt(narrow ? 96.4 : 97, 1.9, -30.9);
  }

  close() {
    this.stage.removeFromParent();
    this.stage.traverse((node) => {
      if (node instanceof T.Points) node.geometry.dispose();
      if (node instanceof T.Points || node instanceof T.Mesh) node.material.dispose();
    });
    this.player.reset(this.arrival, this.ground.surface(this.arrival.x, this.arrival.z), this.heading);
    this.companion.reset({ x: pierTip.x - 2.1, z: dock.z + 0.62 }, this.heading);
  }
}
