import type { Point } from './ground';

const spacing = 0.9;
const margin = 8;
const maxVisited = 500;
const neighbors = [
  [-1, 0], [1, 0], [0, -1], [0, 1],
  [-1, -1], [1, -1], [-1, 1], [1, 1],
];

interface Goal { point: Point; penalty: number }
interface Node extends Point {
  column: number;
  row: number;
  cost: number;
  estimate: number;
  parent?: Node;
}
type ClearPath = (a: Point, b: Point) => boolean;
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

export function findDetour(start: Point, goals: Goal[], clear: ClearPath): Point[] {
  if (!goals.length) return [];
  const points = [start, ...goals.map(({ point }) => point)];
  const minX = Math.min(...points.map(({ x }) => x)) - margin;
  const maxX = Math.max(...points.map(({ x }) => x)) + margin;
  const minZ = Math.min(...points.map(({ z }) => z)) - margin;
  const maxZ = Math.max(...points.map(({ z }) => z)) + margin;
  const estimate = (point: Point) => Math.min(...goals.map((goal) => distance(point, goal.point) + goal.penalty));
  const open: Node[] = [{ x: start.x, z: start.z, column: 0, row: 0, cost: 0, estimate: estimate(start) }];
  const bestCosts = new Map([['0,0', 0]]);

  for (let visited = 0; open.length && visited < maxVisited; visited++) {
    let best = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].estimate < open[best].estimate) best = i;
    }
    const [node] = open.splice(best, 1);
    if (node.cost !== bestCosts.get(`${node.column},${node.row}`)) continue;

    for (const { point } of goals) {
      if (distance(node, point) <= spacing * 1.5 && clear(node, point)) return waypoints(node, point, clear);
    }

    for (const [dx, dz] of neighbors) {
      const column = node.column + dx, row = node.row + dz;
      const x = start.x + column * spacing, z = start.z + row * spacing;
      if (x < minX || x > maxX || z < minZ || z > maxZ) continue;
      const key = `${column},${row}`;
      const cost = node.cost + spacing * Math.hypot(dx, dz);
      if (cost >= (bestCosts.get(key) ?? Infinity) || !clear(node, { x, z })) continue;
      bestCosts.set(key, cost);
      open.push({ x, z, column, row, cost, estimate: cost + estimate({ x, z }), parent: node });
    }
  }
  return [];
}

function waypoints(end: Node, goal: Point, clear: ClearPath) {
  const path = [goal];
  let node = end;
  while (node.parent) {
    path.push({ x: node.x, z: node.z });
    node = node.parent;
  }
  path.reverse();

  const route: Point[] = [];
  let from: Point = node;
  for (let i = 0; i < path.length;) {
    let next = Math.min(i + 6, path.length - 1);
    while (next > i && !clear(from, path[next])) next--;
    from = path[next];
    route.push(from);
    i = next + 1;
  }
  return route;
}
