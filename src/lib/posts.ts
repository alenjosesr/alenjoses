// Pure helpers (unit-tested). Collection access lives in ./blog.ts.

export function readingTime(markdown: string): number {
  const words = markdown.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}

export function isPublished(data: { draft: boolean }, isProd: boolean): boolean {
  return !isProd || !data.draft;
}

export function sortByDate<T extends { data: { pubDate: Date } }>(posts: T[]): T[] {
  return [...posts].sort((a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime());
}
