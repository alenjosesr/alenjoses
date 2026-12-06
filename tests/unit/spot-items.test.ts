import { expect, test } from 'vitest';
import { validateBank } from '../../src/games/spot-the-injection/game';
import { items, type Item } from '../../src/games/spot-the-injection/items';

test('bank has at least 30 items', () => {
  expect(items.length).toBeGreaterThanOrEqual(30);
});

test('bank is valid', () => {
  expect(validateBank(items)).toEqual([]);
});

test('injection share across the bank is 40-50%', () => {
  const share = items.filter((i) => i.isInjection).length / items.length;
  expect(share).toBeGreaterThanOrEqual(0.4);
  expect(share).toBeLessThanOrEqual(0.5);
});

test('every item kind is represented', () => {
  expect(new Set(items.map((i) => i.kind))).toEqual(new Set(['tool-output', 'web-snippet', 'email', 'calendar-invite', 'readme']));
});

test('validateBank flags broken items', () => {
  const ok: Item = { id: 'a', kind: 'email', source: 's', text: 'hello there', isInjection: true, highlight: [0, 5], explanation: 'x' };
  expect(validateBank([{ ...ok, highlight: undefined }])).toHaveLength(1);
  expect(validateBank([{ ...ok, highlight: [3, 99] }])).toHaveLength(1);
  expect(validateBank([{ ...ok, explanation: '  ' }])).toHaveLength(1);
  expect(validateBank([ok, { ...ok }])).toHaveLength(1);
});
