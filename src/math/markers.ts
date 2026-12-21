import * as T from 'three';
import { withinReach } from '../gems/collection';
import type { Ground } from '../ground';
import { stations, type MathStation, type SymbolMark } from './stations';

const colors = { '+': '#ffe485', '−': '#ffbda3', '×': '#94fff0', '÷': '#ecc1ff' };
function badge(mark: SymbolMark) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#17383d';
  ctx.strokeStyle = colors[mark];
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(96, 96, 82, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff9e5';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 122px system-ui';
  ctx.fillText(mark, 96, 91);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.SpriteMaterial({ map, depthWrite: false, fog: false, toneMapped: false });
}

export class MathMarkers {
  private readonly group = new T.Group();
  private readonly placed = new Map<MathStation, T.Group>();
  private dismissed?: MathStation;

  constructor(scene: T.Scene, private readonly ground: Ground) {
    const badges = new Map<SymbolMark, T.SpriteMaterial>();
    const beam = new T.CylinderGeometry(0.085, 0.085, 145, 8);
    const foot = new T.TorusGeometry(0.44, 0.045, 7, 32).rotateX(-Math.PI / 2);
    for (const station of stations) {
      const { x, z, mark } = station;
      if (!badges.has(mark)) badges.set(mark, badge(mark));
      const paint = new T.MeshBasicMaterial({ color: colors[mark], toneMapped: false, fog: false });
      const node = new T.Group();
      const ray = new T.Mesh(beam, paint);
      ray.position.y = 73.5;
      const sign = new T.Sprite(badges.get(mark));
      sign.scale.setScalar(1.18);
      sign.position.y = 1.0;
      const ring = new T.Mesh(foot, paint);
      ring.position.y = 0.095;
      node.position.set(x, ground.surface(x, z), z);
      node.add(ray, sign, ring);
      this.placed.set(station, node);
      this.group.add(node);
    }
    this.group.visible = false;
    scene.add(this.group);
  }

  setActive(active: boolean) {
    this.group.visible = active;
    this.dismissed = undefined;
  }

  refresh(solved: ReadonlySet<string>) {
    for (const [station, node] of this.placed) node.visible = !solved.has(station.id);
  }

  approach(pos: T.Vector3) {
    if (!this.group.visible) return;
    if (this.dismissed && Math.hypot(pos.x - this.dismissed.x, pos.z - this.dismissed.z) > 1.65) this.dismissed = undefined;
    for (const [station, node] of this.placed) {
      if (node.visible && station !== this.dismissed && withinReach(this.ground, pos, station, node.position.y)) {
        this.dismissed = station;
        return station;
      }
    }
  }
}
