import { expect, test } from 'vitest';
import { parseCountValue } from '../../src/lib/count';

test('parses an integer with a suffix', () => {
  expect(parseCountValue('200+')).toEqual({ prefix: '', value: 200, decimals: 0, suffix: '+' });
});

test('keeps decimals', () => {
  expect(parseCountValue('5.5+')).toEqual({ prefix: '', value: 5.5, decimals: 1, suffix: '+' });
});

test('leaves non-numeric phrases alone', () => {
  expect(parseCountValue('~2 weeks')).toBeNull();
});
