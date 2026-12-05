import { describe, expect, test } from 'vitest';
import { resolveTheme } from '../../src/lib/theme';

describe('resolveTheme', () => {
  test('stored choice wins over OS preference', () => {
    expect(resolveTheme('dark', false)).toBe('dark');
    expect(resolveTheme('light', true)).toBe('light');
  });
  test('falls back to OS preference when nothing stored', () => {
    expect(resolveTheme(null, true)).toBe('dark');
  });
  test('ignores garbage stored values', () => {
    expect(resolveTheme('garbage', false)).toBe('light');
  });
});
