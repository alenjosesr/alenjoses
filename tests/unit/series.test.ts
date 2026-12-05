import { expect, test } from 'vitest';
import { groupSeries, seriesPosition, seriesSlug } from '../../src/lib/series';

const post = (id: string, date: string, series?: string) => ({ id, data: { pubDate: new Date(date), series } });
const posts = [
  post('c', '2026-12-03', 'Agent Evals 101'),
  post('x', '2026-12-02'),
  post('a', '2026-11-01', 'Agent Evals 101'),
  post('b', '2026-11-15', 'Agent Evals 101'),
  post('m', '2026-10-01', 'MCP in prod'),
];

test('seriesSlug is lowercase-hyphenated', () => {
  expect(seriesSlug('Agent Evals 101')).toBe('agent-evals-101');
  expect(seriesSlug('  MCP: in Prod! ')).toBe('mcp-in-prod');
});

test('groupSeries collects posts per series, oldest first', () => {
  const g = groupSeries(posts);
  expect([...g.keys()]).toEqual(['agent-evals-101', 'mcp-in-prod']);
  expect(g.get('agent-evals-101')!.name).toBe('Agent Evals 101');
  expect(g.get('agent-evals-101')!.posts.map((p) => p.id)).toEqual(['a', 'b', 'c']);
});

test('seriesPosition gives part N of M, or null outside a series', () => {
  expect(seriesPosition(posts[3], posts)).toEqual({ index: 2, total: 3, name: 'Agent Evals 101', slug: 'agent-evals-101' });
  expect(seriesPosition(posts[1], posts)).toBeNull();
});
