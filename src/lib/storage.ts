// localStorage can throw (Safari private mode, blocked storage). Games must keep working.

export function getNumber(key: string): number | null {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    if (raw == null) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

export function setNumber(key: string, n: number): void {
  try {
    globalThis.localStorage?.setItem(key, String(n));
  } catch {
    /* best score just isn't saved */
  }
}
