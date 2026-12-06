import { afterEach, expect, test } from 'vitest';
import { getNumber, setNumber } from '../../src/lib/storage';

const original = globalThis.localStorage;
afterEach(() => {
  Object.defineProperty(globalThis, 'localStorage', { value: original, configurable: true });
});

test('bestScore store tolerates throwing storage', () => {
  const boom = () => { throw new Error('SecurityError'); };
  Object.defineProperty(globalThis, 'localStorage', { value: { getItem: boom, setItem: boom }, configurable: true });
  expect(getNumber('x')).toBeNull();
  expect(() => setNumber('x', 5)).not.toThrow();
});

test('round-trips numbers when storage works', () => {
  const mem = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    value: { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) },
    configurable: true,
  });
  setNumber('best', 420);
  expect(getNumber('best')).toBe(420);
  mem.set('junk', 'not-a-number');
  expect(getNumber('junk')).toBeNull();
});
