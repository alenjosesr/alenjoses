export type IndexItem = { title: string; kind: 'page' | 'work' | 'post' | 'game'; url: string };

function isSubsequence(q: string, s: string): boolean {
  let i = 0;
  for (const ch of s) if (ch === q[i]) i++;
  return i === q.length;
}

/** Case-insensitive subsequence filter; title prefix > word prefix > substring > scattered. */
export function fuzzyFilter(items: IndexItem[], query: string): IndexItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  const rank = (title: string) => {
    const t = title.toLowerCase();
    if (t.startsWith(q)) return 0;
    if (t.split(/\s+/).some((w) => w.startsWith(q))) return 1;
    if (t.includes(q)) return 2;
    if (isSubsequence(q, t)) return 3;
    return -1;
  };
  return items
    .map((item, i) => ({ item, i, r: rank(item.title) }))
    .filter((x) => x.r >= 0)
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((x) => x.item);
}
