export type Theme = 'light' | 'dark';

/** Control Room is dark for everyone; a stored 'light' choice switches to the printout mode. */
export function resolveTheme(stored: string | null): Theme {
  return stored === 'light' ? 'light' : 'dark';
}
