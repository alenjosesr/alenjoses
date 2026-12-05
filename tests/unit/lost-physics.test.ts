import { describe, expect, test } from 'vitest';
import { collides, createWorld, step, type World } from '../../src/games/lost-page/physics';
import { seededRng } from './helpers';

const run = (w: World, rising: boolean, steps: number, dt = 16) => {
  const rng = seededRng(3);
  for (let i = 0; i < steps; i++) w = step(w, { rising }, dt, rng);
  return w;
};

describe('collides', () => {
  test('overlapping circles collide', () => {
    expect(collides({ x: 0, y: 0, vy: 0, r: 5 }, { x: 9, y: 0, r: 5 })).toBe(true);
  });
  test('separate circles do not', () => {
    expect(collides({ x: 0, y: 0, vy: 0, r: 5 }, { x: 11, y: 0, r: 5 })).toBe(false);
  });
});

describe('step', () => {
  test('holding rises, releasing sinks', () => {
    const w = createWorld(800, 400);
    const up = run(w, true, 10);
    const down = run(w, false, 10);
    expect(up.plane.y).toBeLessThan(w.plane.y);
    expect(down.plane.y).toBeGreaterThan(w.plane.y);
  });

  test('huge frame gaps are clamped to 50ms', () => {
    const w = createWorld(800, 400);
    const rng = seededRng(1);
    const a = step(w, { rising: false }, 5000, rng);
    const b = step(w, { rising: false }, 50, seededRng(1));
    expect(a.distance).toBeCloseTo(b.distance);
  });

  test('leaving the bottom edge ends the game', () => {
    const w = createWorld(800, 400);
    const after = step({ ...w, plane: { ...w.plane, y: 401 } }, { rising: false }, 16, seededRng(1));
    expect(after.over).toBe(true);
  });

  test('distance only grows while playing', () => {
    let w = createWorld(800, 400);
    const rng = seededRng(5);
    let prev = w.distance;
    for (let i = 0; i < 60 && !w.over; i++) {
      w = step(w, { rising: i % 3 === 0 }, 16, rng);
      expect(w.distance).toBeGreaterThanOrEqual(prev);
      prev = w.distance;
    }
  });

  test('a finished world does not change', () => {
    const w = { ...createWorld(800, 400), over: true };
    expect(step(w, { rising: true }, 16, seededRng(1))).toEqual(w);
  });
});
