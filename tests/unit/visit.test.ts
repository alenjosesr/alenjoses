import { expect, test } from 'vitest';
import { AWAY_MS, isNewVisit } from '../../src/lib/visit';

const now = Date.UTC(2026, 11, 21, 12);

test('a browser that was never here is on a new visit', () => {
  expect(isNewVisit(null, now)).toBe(true);
});

test('coming back within 30 minutes is the same visit', () => {
  expect(AWAY_MS).toBe(30 * 60 * 1000);
  expect(isNewVisit(now - 5 * 60 * 1000, now)).toBe(false);
  expect(isNewVisit(now - AWAY_MS + 1, now)).toBe(false);
});

test('coming back after 30 minutes or more is a new visit', () => {
  expect(isNewVisit(now - AWAY_MS, now)).toBe(true);
  expect(isNewVisit(now - 3 * 24 * 60 * 60 * 1000, now)).toBe(true);
});

test('a time in the future, from a changed clock, counts as a new visit', () => {
  expect(isNewVisit(now + 60 * 60 * 1000, now)).toBe(true);
});
