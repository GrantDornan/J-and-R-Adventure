export interface Point { x: number; z: number }
export interface Ground {
  safeSurface?(x: number, z: number): boolean;
  surface(x: number, z: number): number;
  blocked(x: number, z: number, feet: number, radius: number, step: number, from?: Point): boolean;
}

export const studioGround: Ground = {
  surface: () => 0,
  blocked: (x, z) => Math.abs(x) > 8 || Math.abs(z) > 8,
};

export function canTravel(ground: Ground, a: Point, b: Point, radius: number, step: number) {
  const count = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) / 0.58);
  let feet = ground.surface(a.x, a.z);
  for (let index = 1; index <= count; index++) {
    const x = a.x + (b.x - a.x) * index / count;
    const z = a.z + (b.z - a.z) * index / count;
    if (ground.blocked(x, z, feet, radius, step)) return false;
    const next = ground.surface(x, z);
    if (Math.abs(next - feet) > 0.58) return false;
    feet = next;
  }
  return true;
}
