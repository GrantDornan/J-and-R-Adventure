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
  const distance = Math.hypot(a.x - b.x, a.z - b.z);
  if (!distance) return true;
  const count = Math.ceil(distance / 0.25);
  let feet = ground.surface(a.x, a.z);
  let from = a;
  for (let index = 0; index <= count; index++) {
    // Check the first stride closely so a shortcut cannot cut across a corner at our feet.
    const fraction = index ? index / count : Math.min(0.02 / distance, 0.5 / count);
    const x = a.x + (b.x - a.x) * fraction;
    const z = a.z + (b.z - a.z) * fraction;
    if (ground.safeSurface?.(x, z) === false || ground.blocked(x, z, feet, radius, step, from)) return false;
    const next = ground.surface(x, z);
    if (Math.abs(next - feet) > 0.58) return false;
    feet = next;
    from = { x, z };
  }
  return true;
}
