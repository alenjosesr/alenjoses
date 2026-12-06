export type CountValue = { prefix: string; value: number; decimals: number; suffix: string };

/** "200+" → count-up target. Phrases like "~2 weeks" are not counted. */
export function parseCountValue(text: string): CountValue | null {
  const m = /^([#$]?)(\d+(?:\.(\d+))?)([+%xkKmM]*)$/.exec(text.trim());
  if (!m) return null;
  return { prefix: m[1], value: Number(m[2]), decimals: m[3]?.length ?? 0, suffix: m[4] };
}
