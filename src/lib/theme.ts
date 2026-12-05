export type Theme = 'light' | 'dark';

/** Pick the active theme: a valid stored choice wins, otherwise follow the OS. */
export function resolveTheme(stored: string | null, prefersDark: boolean): Theme {
  if (stored === 'light' || stored === 'dark') return stored;
  return prefersDark ? 'dark' : 'light';
}
