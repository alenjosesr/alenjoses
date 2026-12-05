// Pure, framework-free physics for Lost Page. World units are logical canvas pixels.

export type Plane = { x: number; y: number; vy: number; r: number };
export type Blob = { x: number; y: number; r: number };
export type World = { plane: Plane; blobs: Blob[]; speed: number; distance: number; over: boolean; width: number; height: number };

export const BEST_KEY = 'lost-best';

const GRAVITY = 900; // px/s²
const LIFT = 1600; // px/s² while holding
const MAX_VY = 420;
const BASE_SPEED = 180;
const MAX_SPEED = 520;
const SPACING = 220; // px between spawned blocks
const MAX_DT = 50; // ms; protects against tab-switch jumps

export function createWorld(width: number, height: number): World {
  return {
    plane: { x: width * 0.2, y: height / 2, vy: 0, r: 10 },
    blobs: [],
    speed: BASE_SPEED,
    distance: 0,
    over: false,
    width,
    height,
  };
}

export function collides(p: Plane, b: Blob): boolean {
  const dx = p.x - b.x;
  const dy = p.y - b.y;
  return dx * dx + dy * dy < (p.r + b.r) * (p.r + b.r);
}

export function step(world: World, input: { rising: boolean }, dtMs: number, rng: () => number): World {
  if (world.over) return world;
  const dt = Math.min(Math.max(dtMs, 0), MAX_DT) / 1000;
  const { width, height } = world;

  const accel = GRAVITY - (input.rising ? LIFT : 0);
  const vy = Math.max(-MAX_VY, Math.min(MAX_VY, world.plane.vy + accel * dt));
  const plane = { ...world.plane, vy, y: world.plane.y + vy * dt };

  const move = world.speed * dt;
  const blobs = world.blobs.map((b) => ({ ...b, x: b.x - move })).filter((b) => b.x > -b.r);
  const rightmost = blobs.reduce((m, b) => Math.max(m, b.x), -Infinity);
  if (rightmost < width - SPACING) {
    const r = 14 + rng() * 16;
    blobs.push({ x: width + r, y: r + rng() * (height - 2 * r), r });
  }

  const distance = world.distance + move;
  const speed = Math.min(MAX_SPEED, BASE_SPEED + distance * 0.02);
  const hitEdge = plane.y - plane.r < 0 || plane.y + plane.r > height;
  const over = hitEdge || blobs.some((b) => collides(plane, b));

  return { ...world, plane, blobs, speed, distance, over };
}
