/** The years the stats actions accept; the year and month buttons never ask outside them. */
export const MIN_STATS_YEAR = 2020;
export const MAX_STATS_YEAR = 2100;

/**
 * The first year the stats buttons go back to: the first with a session. `null` means that year
 * is not known, which leaves every accepted year reachable rather than none.
 */
export function firstStatsYear(firstSessionYear: number | null, currentYear: number): number {
  if (firstSessionYear === null) return MIN_STATS_YEAR;
  return Math.max(MIN_STATS_YEAR, Math.min(currentYear, firstSessionYear));
}
