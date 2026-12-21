import * as T from 'three';
import { SUMMIT } from '../world/landscape';

type Stroke = readonly [number, number, number, number];
const strokes: Record<string, Stroke[]> = {
  '+': [[-1, 0, 1, 0], [0, -1, 0, 1]],
  '−': [[-1, 0, 1, 0]],
  '×': [[-0.85, -0.85, 0.85, 0.85], [-0.85, 0.85, 0.85, -0.85]],
  '=': [[-1, 0.39, 1, 0.39], [-1, -0.39, 1, -0.39]],
  '<': [[0.78, 0.96, -0.78, 0], [-0.78, 0, 0.78, -0.96]],
};
const marks = Object.keys(strokes);
const palette = [0xffc75e, 0x62efff, 0xff88bd, 0xabff92, 0xc7a5ff];
const duration = 20;

function glowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, '#ffffff');
  gradient.addColorStop(0.18, '#fffffff0');
  gradient.addColorStop(0.40, '#ffffff80');
  gradient.addColorStop(1, '#ffffff00');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(canvas);
}

interface Cue { time: number; x: number; y: number; mark: string; scale: number }

function burst(cue: Cue, texture: T.Texture) {
  const color = new T.Color(palette[marks.indexOf(cue.mark)]);
  const root = new T.Group();
  const sparks: { x: number; y: number; z: number; glyph: boolean }[] = [];
  for (const [x1, y1, x2, y2] of strokes[cue.mark]) {
    for (let i = 0; i <= 38; i++) {
      sparks.push({ x: T.MathUtils.lerp(x1, x2, i / 38), y: T.MathUtils.lerp(y1, y2, i / 38), z: 0, glyph: true });
    }
  }
  // Curved chains of embers radiate around the slower, brighter symbol.
  for (let ray = 0; ray < 32; ray++) {
    const angle = ray * Math.PI / 16 + cue.time + 0.045 * Math.sin(ray * 4.3);
    const radius = 1.3 + (ray % 5) * 0.16;
    for (let j = 0; j < 7; j++) {
      const r = radius * (1 - j * 0.041);
      sparks.push({ x: r * Math.cos(angle), y: r * Math.sin(angle) + j * j * 0.0023, z: 0.33 * Math.sin(ray * 1.7), glyph: false });
    }
  }
  const positions = new T.Float32BufferAttribute(new Float32Array(sparks.length * 3), 3).setUsage(T.DynamicDrawUsage);
  const colors = positions.clone();
  const geometry = new T.BufferGeometry().setAttribute('position', positions).setAttribute('color', colors);
  const mat = new T.PointsMaterial({ map: texture, size: 0.64, vertexColors: true, transparent: true, depthWrite: false,
    blending: T.AdditiveBlending, fog: false, toneMapped: false });
  const points = new T.Points(geometry, mat);
  points.frustumCulled = false;
  root.add(points);
  const rocketMaterial = new T.SpriteMaterial({ map: texture, color: 0xffe7ab, transparent: true, depthWrite: false,
    blending: T.AdditiveBlending, toneMapped: false });
  const trail = Array.from({ length: 13 }, () => new T.Sprite(rocketMaterial));
  root.add(...trail);
  return { root, update(time: number, narrow: boolean) {
    const age = time - cue.time;
    root.visible = age >= -0.85 && age < 2.85;
    if (!root.visible) return;
    root.position.set(SUMMIT.x + cue.x * (narrow ? 0.67 : 1), cue.y, SUMMIT.z - 28);
    const size = cue.scale * (narrow ? 0.78 : 1);
    trail.forEach((spark, i) => {
      const t = (age + 0.85 - i * 0.016) / 0.85;
      spark.visible = t >= 0 && t <= 1;
      spark.position.set((1 - t) * -cue.x * 0.3, -15 * (1 - t), 0);
      spark.scale.setScalar(0.52 * (1 - i / 14));
    });
    points.visible = age >= 0;
    if (!points.visible) return;
    const grow = 1 - Math.pow(1 - Math.min(1, age / 0.57), 3);
    const fade = 1 - T.MathUtils.smoothstep(age, 1.85, 2.85);
    sparks.forEach((p, i) => {
      const spread = p.glyph ? grow : grow * (1 + age * 0.35);
      const drop = p.glyph ? Math.max(0, age - 1.65) ** 2 * 0.7 : age * age * 0.62;
      positions.setXYZ(i, p.x * size * spread, p.y * size * spread - drop, p.z * size * spread);
      const twinkle = 0.84 + 0.16 * Math.sin(i * 3.7 + age * 8);
      const light = fade * twinkle * (p.glyph ? 1 : 0.72 * (1 - T.MathUtils.smoothstep(age, 0.8, 2.5)));
      colors.setXYZ(i, light * color.r, light * color.g, light * color.b);
    });
    positions.needsUpdate = colors.needsUpdate = true;
  }, dispose() { geometry.dispose(); mat.dispose(); rocketMaterial.dispose(); } };
}

export class SummitFireworks {
  readonly camera = new T.PerspectiveCamera(48, 1, 0.09, 790);
  private elapsed = 0;
  private readonly group = new T.Group();
  private readonly texture = glowTexture();
  private readonly bursts;
  constructor(scene: T.Scene, private readonly peakY: number) {
    const cues: Cue[] = [];
    for (let i = 0; i < 7; i++) {
      cues.push({ time: 0.85 + i * 2.04, x: [0, -5.8, 4.9, -3.4, 5.2, -6, 2.3][i],
        y: peakY + 11 + (i % 3) * 2.1, mark: marks[i % 5], scale: 2.25 });
    }
    // The five launch trails converge in time, with two staggered rows in the sky.
    const finale = [[-8, 13], [-4, 18], [0, 12], [4, 18], [8, 13]];
    finale.forEach(([x, y], i) => cues.push({ time: 16.45 + i * 0.19, x, y: peakY + y, mark: marks[i], scale: 1.65 }));
    this.bursts = cues.map(cue => burst(cue, this.texture));
    this.group.add(...this.bursts.map(b => b.root));
    scene.add(this.group);
  }

  update(dt: number, aspect: number) {
    this.elapsed = Math.min(duration, this.elapsed + dt);
    this.camera.aspect = aspect;
    this.camera.fov = Math.max(47, T.MathUtils.radToDeg(2 * Math.atan(0.26 / aspect)));
    this.camera.updateProjectionMatrix();
    this.camera.position.set(SUMMIT.x, this.peakY + 3.6, SUMMIT.z + 7.2);
    this.camera.lookAt(SUMMIT.x, this.peakY + 10.6, SUMMIT.z - 28);
    for (const burst of this.bursts) burst.update(this.elapsed, aspect < 0.9);
    return this.elapsed >= duration;
  }

  close() {
    this.group.removeFromParent();
    this.bursts.forEach(burst => burst.dispose());
    this.texture.dispose();
  }
}
