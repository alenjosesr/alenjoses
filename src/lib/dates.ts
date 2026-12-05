/** Whole years since a YYYY-MM start, floored to the nearest half year. */
export function yearsSince(start: string, now: Date): number {
  const [y, m] = start.split('-').map(Number);
  const months = (now.getUTCFullYear() - y) * 12 + (now.getUTCMonth() + 1 - m);
  return Math.floor(Math.max(0, months) / 6) / 2;
}

/** "Nov 2026" */
export function formatDate(d: Date): string {
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}
