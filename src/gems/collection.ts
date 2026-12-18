import * as T from 'three';
import type { Ground } from '../ground';
import { specimenModel, specimenPortraits } from './models';
import { pinecrestGems, specimenIds, type GemId, type GemPlacement } from './specimens';

const storagePrefix = 'jra-gem-v1:';
const knownIds = new Set<string>(specimenIds);
const reach = 1.02;

interface PlacedGem {
  placement: GemPlacement;
  height: number;
  root: T.Group;
  glint: T.Sprite;
}

function sparkleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const paint = canvas.getContext('2d')!;
  const halo = paint.createRadialGradient(32, 32, 1, 32, 32, 31);
  halo.addColorStop(0, 'rgba(255,245,184,.92)');
  halo.addColorStop(0.25, 'rgba(255,232,146,.32)');
  halo.addColorStop(1, 'rgba(255,232,146,0)');
  paint.fillStyle = halo;
  paint.fillRect(0, 0, 64, 64);
  paint.fillStyle = '#fff8d3';
  paint.beginPath();
  paint.moveTo(32, 7);
  paint.lineTo(35, 28);
  paint.lineTo(52, 32);
  paint.lineTo(35, 36);
  paint.lineTo(32, 57);
  paint.lineTo(29, 36);
  paint.lineTo(12, 32);
  paint.lineTo(29, 28);
  paint.closePath();
  paint.fill();
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

export function withinReach(ground: Ground, position: T.Vector3, placement: GemPlacement, height: number) {
  const distance = Math.hypot(placement.x - position.x, placement.z - position.z);
  if (distance > reach || Math.abs(position.y - height) > 0.42) return false;
  const samples = Math.max(1, Math.ceil(distance / 0.09));
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const x = T.MathUtils.lerp(position.x, placement.x, t);
    const z = T.MathUtils.lerp(position.z, placement.z, t);
    const handHeight = T.MathUtils.lerp(position.y, height, t) + 0.31;
    if (ground.blocked(x, z, handHeight, 0.07, 0)) return false;
  }
  return true;
}

export class GemCollection {
  readonly portraits: ReadonlyMap<GemId, string>;
  private discoveries = new Set<GemId>();
  private placed: PlacedGem[] = [];
  private readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  constructor(scene: T.Scene, private readonly ground: Ground, renderer: T.WebGLRenderer,
    private readonly onCount: (count: number) => void,
    readonly placements: readonly GemPlacement[] = pinecrestGems) {
    const models = new Map(specimenIds.map((id) => [id, specimenModel(id)]));
    this.portraits = specimenPortraits(renderer, models);
    const sparkle = sparkleTexture();
    for (const placement of placements) {
      const { id, x, z } = placement;
      const height = ground.surface(x, z);
      const root = new T.Group();
      const model = models.get(id)!.clone();
      const glint = new T.Sprite(new T.SpriteMaterial({
        map: sparkle, transparent: true, depthWrite: false, opacity: 0.82, toneMapped: false,
      }));
      glint.position.set(0.23, 0.7, 0.09);
      glint.scale.setScalar(0.59);
      model.position.y = 0.045;
      root.name = `Collectible ${id}`;
      root.position.set(x, height, z);
      root.add(model, glint);
      scene.add(root);
      this.placed.push({ placement, height, root, glint });
    }
    for (const id of specimenIds) {
      if (this.wasSaved(id)) this.markFound(id);
    }
    this.onCount(this.found.size);
    window.addEventListener('storage', (event) => {
      if (!event.key?.startsWith(storagePrefix) || event.newValue !== '1') return;
      const id = event.key.slice(storagePrefix.length);
      if (knownIds.has(id)) this.markFound(id as GemId);
    });
  }

  get found(): ReadonlySet<GemId> { return this.discoveries; }

  private wasSaved(id: GemId) {
    try {
      return localStorage.getItem(storagePrefix + id) === '1';
    } catch { return false; }
  }

  private markFound(id: GemId) {
    this.discoveries.add(id);
    for (const item of this.placed) if (item.placement.id === id) item.root.visible = false;
    this.onCount(this.found.size);
  }

  update(time: number) {
    if (this.reducedMotion.matches) return;
    for (let index = 0; index < this.placed.length; index++) {
      const { root, glint } = this.placed[index];
      if (!root.visible) continue;
      const shimmer = 0.5 + 0.5 * Math.sin(time * 3.7 + index * 0.71);
      glint.material.opacity = 0.44 + shimmer * 0.49;
      glint.scale.setScalar(0.46 + shimmer * 0.22);
      glint.position.y = 0.69 + 0.09 * Math.sin(time * 1.9 + index);
    }
  }

  pickup(position: T.Vector3) {
    const item = this.placed.find(({ root, placement, height }) =>
      root.visible && withinReach(this.ground, position, placement, height));
    if (!item) return undefined;
    const { id } = item.placement;
    const saved = this.wasSaved(id);
    this.markFound(id);
    if (saved) return undefined;
    try {
      // Store each gem independently so pickups in two tabs cannot overwrite each other.
      localStorage.setItem(storagePrefix + id, '1');
    } catch { /* Keep the session playable. */ }
    return item.placement;
  }
}
