import { expect, test } from 'vitest';
import { formatDate, yearsSince } from '../../src/lib/dates';

test('yearsSince floors to the nearest half year', () => {
  expect(yearsSince('2021-05', new Date('2026-12-06'))).toBe(5.5);
  expect(yearsSince('2021-05', new Date('2027-05-02'))).toBe(6);
});

test('formatDate gives short month and year', () => {
  expect(formatDate(new Date('2026-11-03'))).toBe('Nov 2026');
});
