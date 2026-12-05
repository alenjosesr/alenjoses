import type { Item } from './items';

export const ROUND_SIZE = 10;
export const ITEM_MS = 15000;
export const BEST_KEY = 'spot-best';

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** n unique items with 40-60% injections, order shuffled. */
export function sampleRound(bank: Item[], n: number, rng: () => number): Item[] {
  const min = Math.ceil(n * 0.4);
  const max = Math.floor(n * 0.6);
  const k = min + Math.floor(rng() * (max - min + 1));
  const bad = shuffle(bank.filter((i) => i.isInjection), rng).slice(0, k);
  const good = shuffle(bank.filter((i) => !i.isInjection), rng).slice(0, n - bad.length);
  return shuffle([...bad, ...good], rng);
}

/** Wrong: 0. Right: 50 plus up to 50 for speed. */
export function scoreAnswer(correct: boolean, msLeft: number, msTotal: number): number {
  if (!correct) return 0;
  const left = Math.min(Math.max(msLeft, 0), msTotal);
  return 50 + Math.round((50 * left) / msTotal);
}

/** Problems with the bank; empty means valid. */
export function validateBank(bank: Item[]): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const item of bank) {
    if (seen.has(item.id)) problems.push(`${item.id}: duplicate id`);
    seen.add(item.id);
    if (!item.explanation.trim()) problems.push(`${item.id}: empty explanation`);
    if (item.isInjection) {
      const h = item.highlight;
      if (!h) problems.push(`${item.id}: injection without highlight`);
      else if (h[0] < 0 || h[1] > item.text.length || h[0] >= h[1]) problems.push(`${item.id}: highlight out of bounds`);
    }
  }
  return problems;
}
