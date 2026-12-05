import { describe, expect, test } from 'vitest';
import { isPublished, readingTime, sortByDate } from '../../src/lib/posts';

describe('readingTime', () => {
  test('rounds words / 220 up', () => {
    expect(readingTime('word '.repeat(440))).toBe(2);
    expect(readingTime('word '.repeat(441))).toBe(3);
  });
  test('is at least one minute', () => {
    expect(readingTime('')).toBe(1);
  });
});

describe('isPublished', () => {
  test('getPublishedPosts excludes drafts in production', () => {
    expect(isPublished({ draft: true }, true)).toBe(false);
    expect(isPublished({ draft: false }, true)).toBe(true);
  });
  test('drafts are visible in dev', () => {
    expect(isPublished({ draft: true }, false)).toBe(true);
  });
});

test('sortByDate puts newest first', () => {
  const a = { data: { pubDate: new Date('2026-09-01') }, id: 'a' };
  const b = { data: { pubDate: new Date('2026-11-01') }, id: 'b' };
  expect(sortByDate([a, b]).map((p) => p.id)).toEqual(['b', 'a']);
});
