import { describe, expect, test } from 'vitest';
import { sampleRound, scoreAnswer } from '../../src/games/spot-the-injection/game';
import { items } from '../../src/games/spot-the-injection/items';
import { seededRng } from './helpers';

describe('scoreAnswer', () => {
  test('wrong answers score zero', () => {
    expect(scoreAnswer(false, 9000, 15000)).toBe(0);
  });
  test('fast right answers score up to 100', () => {
    expect(scoreAnswer(true, 15000, 15000)).toBe(100);
  });
  test('slow right answers still score 50', () => {
    expect(scoreAnswer(true, 0, 15000)).toBe(50);
    expect(scoreAnswer(true, -5, 15000)).toBe(50);
  });
});

describe('sampleRound', () => {
  test('draws 10 unique items with 4 to 6 injections', () => {
    const round = sampleRound(items, 10, seededRng(1));
    expect(new Set(round.map((i) => i.id)).size).toBe(10);
    const injections = round.filter((i) => i.isInjection).length;
    expect(injections).toBeGreaterThanOrEqual(4);
    expect(injections).toBeLessThanOrEqual(6);
  });
  test('is repeatable for the same seed', () => {
    const a = sampleRound(items, 10, seededRng(7)).map((i) => i.id);
    const b = sampleRound(items, 10, seededRng(7)).map((i) => i.id);
    expect(a).toEqual(b);
  });
  test('holds the 40-60% balance across many seeds', () => {
    for (let s = 0; s < 200; s++) {
      const n = sampleRound(items, 10, seededRng(s)).filter((i) => i.isInjection).length;
      expect(n >= 4 && n <= 6).toBe(true);
    }
  });
});
