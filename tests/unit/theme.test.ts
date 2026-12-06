import { describe, expect, test } from 'vitest';
import { resolveTheme } from '../../src/lib/theme';

describe('resolveTheme', () => {
  test('dark is the default for every visitor', () => {
    expect(resolveTheme(null)).toBe('dark');
  });
  test('a stored light choice switches to the printout mode', () => {
    expect(resolveTheme('light')).toBe('light');
    expect(resolveTheme('dark')).toBe('dark');
  });
  test('ignores garbage stored values', () => {
    expect(resolveTheme('garbage')).toBe('dark');
  });
});
