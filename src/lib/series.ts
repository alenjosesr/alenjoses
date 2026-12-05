type SeriesPost = { id: string; data: { pubDate: Date; series?: string } };
export type Series<T extends SeriesPost> = { name: string; posts: T[] };

export function seriesSlug(name: string): string {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/** Posts grouped by series slug, each series oldest first. Insertion order follows first appearance. */
export function groupSeries<T extends SeriesPost>(posts: T[]): Map<string, Series<T>> {
  const out = new Map<string, Series<T>>();
  for (const p of posts) {
    if (!p.data.series) continue;
    const slug = seriesSlug(p.data.series);
    if (!out.has(slug)) out.set(slug, { name: p.data.series, posts: [] });
    out.get(slug)!.posts.push(p);
  }
  for (const s of out.values()) s.posts.sort((a, b) => a.data.pubDate.valueOf() - b.data.pubDate.valueOf());
  return out;
}

export function seriesPosition<T extends SeriesPost>(post: T, posts: T[]) {
  if (!post.data.series) return null;
  const slug = seriesSlug(post.data.series);
  const s = groupSeries(posts).get(slug)!;
  return { index: s.posts.findIndex((p) => p.id === post.id) + 1, total: s.posts.length, name: s.name, slug };
}
