import { daysBetweenCalendarDates } from "@/lib/utils/calendar-date";

/**
 * Stitches per calendar day from `first` to `last`, both days counted, whether or not she
 * stitched on them (SES-004). The one definition of a daily average: every figure uses it.
 *
 * Null when `first` is after `last`, which leaves no day to divide by: a session logged ahead of
 * the stats timezone is dated tomorrow there (SES-002).
 */
export function dailyAverage(stitches: number, first: string, last: string): number | null {
  const days = daysBetweenCalendarDates(last, first) + 1;
  return days > 0 ? stitches / days : null;
}
