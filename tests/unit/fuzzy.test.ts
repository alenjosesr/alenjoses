import { expect, test } from 'vitest';
import { fuzzyFilter, type IndexItem } from '../../src/lib/fuzzy';

const items: IndexItem[] = [
  { title: 'Home', kind: 'page', url: '/' },
  { title: 'An agentic insights platform', kind: 'work', url: '/work/ai-insights-platform/' },
  { title: 'ART triage agent', kind: 'work', url: '/work/art-triage-agent/' },
  { title: 'Spot the Injection', kind: 'game', url: '/play/spot-the-injection/' },
  { title: 'Resume', kind: 'page', url: '/resume/' },
];

test('finds a game by name', () => {
  expect(fuzzyFilter(items, 'spot')[0].title).toBe('Spot the Injection');
});

test('prefix matches rank above scattered subsequences', () => {
  const res = fuzzyFilter(items, 'ar');
  expect(res[0].title).toBe('ART triage agent');
  expect(res.map((r) => r.title)).toContain('An agentic insights platform');
});

test('empty query returns everything', () => {
  expect(fuzzyFilter(items, '')).toHaveLength(items.length);
});

test('no match returns nothing', () => {
  expect(fuzzyFilter(items, 'zzz')).toEqual([]);
});

test('is case-insensitive', () => {
  expect(fuzzyFilter(items, 'RESU')[0].title).toBe('Resume');
});
