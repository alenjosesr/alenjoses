/** localStorage key: when this browser last opened any page of the site (ms since 1970). */
export const LAST_VISIT_KEY = 'last-visit';
/** Away this long or more, the next page opens a new visit: the home page builds itself again and the visit is counted. */
export const AWAY_MS = 30 * 60 * 1000;

export function isNewVisit(last: number | null, now: number): boolean {
  return last === null || now - last >= AWAY_MS || last > now;
}
