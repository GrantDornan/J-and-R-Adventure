import * as T from 'three';
import type { Ground, Point } from '../ground';
import { specimenModel, specimenPortraits } from './models';
import { pinecrestGems, specimenIds, type GemId, type GemPlacement } from './specimens';

const storagePrefix = 'jra-gem-v1:';
const finaleKey = 'jra-crystal-peaks-finale-v1';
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

export function withinReach(ground: Ground, position: T.Vector3, placement: Point, height: number) {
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
  private readonly discoveries = new Set<GemId>();
  private readonly placed: PlacedGem[] = [];
  private readonly group = new T.Group();
  private readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  private finaleSeen = this.wasSaved(finaleKey);

  constructor(scene: T.Scene, private readonly ground: Ground, renderer: T.WebGLRenderer,
    private readonly onCount: (found: ReadonlySet<GemId>) => void,
    readonly placements: readonly GemPlacement[] = pinecrestGems) {
    this.group.visible = false;
    scene.add(this.group);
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
      glint.visible = placement.hunt === 'trail';
      model.position.y = 0.045;
      root.name = `Collectible ${id}`;
      root.position.set(x, height, z);
      root.add(model, glint);
      this.group.add(root);
      this.placed.push({ placement, height, root, glint });
    }
    for (const id of specimenIds) {
      if (this.wasSaved(storagePrefix + id)) this.discoveries.add(id);
    }
    this.refresh();
    window.addEventListener('storage', (event) => {
      if (event.key === null) {
        this.discoveries.clear();
        this.finaleSeen = false;
        this.refresh();
        return;
      }
      if (event.key === finaleKey) this.finaleSeen = event.newValue === '1';
      if (!event.key.startsWith(storagePrefix)) return;
      const id = event.key.slice(storagePrefix.length);
      if (!knownIds.has(id)) return;
      if (event.newValue === '1') this.discoveries.add(id as GemId);
      else this.discoveries.delete(id as GemId);
      this.refresh();
    });
  }

  get found(): ReadonlySet<GemId> { return this.discoveries; }
  get complete() { return this.placements.every(({ id }) => this.discoveries.has(id)); }
  get finaleReady() { return this.complete && !this.finaleSeen; }

  setActive(active: boolean) { this.group.visible = active; }

  finishFinale() {
    if (!this.complete) return;
    this.finaleSeen = true;
    try { localStorage.setItem(finaleKey, '1'); } catch { /* The session still remembers the finale. */ }
  }

  reset() {
    this.discoveries.clear();
    this.finaleSeen = false;
    try {
      for (const id of specimenIds) localStorage.removeItem(storagePrefix + id);
      localStorage.removeItem(finaleKey);
    } catch { /* Reset the session when browser storage is unavailable. */ }
    this.refresh();
  }

  private wasSaved(key: string) {
    try {
      return localStorage.getItem(key) === '1';
    } catch { return false; }
  }

  private refresh() {
    for (const { root, placement } of this.placed) root.visible = !this.discoveries.has(placement.id);
    this.onCount(this.found);
  }

  update(time: number, player: T.Vector3) {
    if (!this.group.visible) return;
    for (let index = 0; index < this.placed.length; index++) {
      const { root, glint, placement } = this.placed[index];
      if (!root.visible) continue;
      glint.visible = placement.hunt === 'trail' || Math.hypot(player.x - placement.x, player.z - placement.z) < 3.25;
      if (!glint.visible || this.reducedMotion.matches) continue;
      const shimmer = 0.5 + 0.5 * Math.sin(time * 3.7 + index * 0.71);
      glint.material.opacity = 0.44 + shimmer * 0.49;
      glint.scale.setScalar(0.46 + shimmer * 0.22);
      glint.position.y = 0.69 + 0.09 * Math.sin(time * 1.9 + index);
    }
  }

  pickup(position: T.Vector3) {
    if (!this.group.visible) return undefined;
    const item = this.placed.find(({ root, placement, height }) =>
      root.visible && withinReach(this.ground, position, placement, height));
    if (!item) return undefined;
    const { id } = item.placement;
    const saved = this.wasSaved(storagePrefix + id);
    this.discoveries.add(id);
    this.refresh();
    if (saved) return undefined;
    try {
      // Store each gem independently so pickups in two tabs cannot overwrite each other.
      localStorage.setItem(storagePrefix + id, '1');
    } catch { /* Keep the session playable. */ }
    return item.placement;
  }
}
