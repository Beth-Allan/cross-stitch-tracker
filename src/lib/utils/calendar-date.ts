/**
 * Calendar dates — the one convention for date-only values.
 *
 * Session dates and project start/finish/FFO dates are calendar dates: they carry no
 * time and no zone. The convention (docs/ARCHITECTURE.md, "Calendar dates") is to store
 * a calendar date as the **UTC-midnight instant** of that date and to read every date
 * part back **in UTC**. Reading such an instant in a local zone lands on the previous
 * day, which is exactly the defect this module exists to make impossible.
 *
 * "Now" is the only genuine instant in the system: it is resolved in the user's
 * timezone by `currentCalendarDate` and immediately reduced to a calendar date, after
 * which all arithmetic is calendar arithmetic and daylight saving cannot reach it.
 */

const CALENDAR_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 86_400_000;
const FURTHEST_AHEAD_OF_UTC_MS = 14 * 60 * 60 * 1000;

const DEFAULT_FORMAT_OPTIONS: Intl.DateTimeFormatOptions = {
  month: "short",
  day: "numeric",
  year: "numeric",
};

/** Parses `YYYY-MM-DD` into the UTC-midnight instant that stores it. */
export function parseCalendarDate(value: string): Date {
  if (!CALENDAR_DATE_PATTERN.test(value)) {
    throw new Error(`Not a calendar date (expected YYYY-MM-DD): "${value}"`);
  }
  const instant = new Date(`${value}T00:00:00.000Z`);
  // V8 rolls impossible days over ("2026-02-31" becomes March 3) — the round trip catches it
  if (Number.isNaN(instant.getTime()) || instant.toISOString().slice(0, 10) !== value) {
    throw new Error(`Not a calendar date (no such day): "${value}"`);
  }
  return instant;
}

/** Whether a string is a calendar date: `YYYY-MM-DD`, naming a day that exists. */
export function isCalendarDate(value: string): boolean {
  try {
    parseCalendarDate(value);
    return true;
  } catch {
    return false;
  }
}

/** Whether a stored instant has a four-digit year, which is all a calendar date can hold. */
export function isInCalendarDateRange(value: Date): boolean {
  // Past year 9999 toISOString() switches to expanded years ("+015400-05-07T…"), which would
  // slice into a malformed date rather than failing
  return value.toISOString().length === 24;
}

/** Reads the calendar date a stored instant represents, in UTC. */
export function toCalendarDate(value: Date): string {
  const iso = value.toISOString();
  if (!isInCalendarDateRange(value)) {
    throw new Error(`Date outside the calendar-date range: ${iso}`);
  }
  return iso.slice(0, 10);
}

/** The calendar date it is *right now* in the given IANA timezone. */
export function currentCalendarDate(timeZone: string, now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

/** The calendar date it is right now where this device is: Beth's own today, in the browser only. */
export function deviceCalendarDate(now: Date = new Date()): string {
  return currentCalendarDate(Intl.DateTimeFormat().resolvedOptions().timeZone, now);
}

/**
 * The latest calendar date it is right now anywhere on Earth: the furthest-ahead clocks run at
 * UTC+14. Any later date is in the future wherever the user happens to be.
 */
export function latestCalendarDateAnywhere(now: Date = new Date()): string {
  return toCalendarDate(new Date(now.getTime() + FURTHEST_AHEAD_OF_UTC_MS));
}

/** Moves a calendar date by whole days. Immune to daylight saving by construction. */
export function addCalendarDays(value: string, days: number): string {
  return toCalendarDate(new Date(parseCalendarDate(value).getTime() + days * MS_PER_DAY));
}

/** Whole calendar days from `earlier` to `later` — negative when `later` is earlier. */
export function daysBetweenCalendarDates(later: string, earlier: string): number {
  return Math.round(
    (parseCalendarDate(later).getTime() - parseCalendarDate(earlier).getTime()) / MS_PER_DAY,
  );
}

/** The Monday that starts the stitching week containing this date (SES-001). */
export function startOfCalendarWeek(value: string): string {
  const daysSinceMonday = (parseCalendarDate(value).getUTCDay() + 6) % 7;
  return addCalendarDays(value, -daysSinceMonday);
}

/** The first day of the month containing this date. */
export function startOfCalendarMonth(value: string): string {
  return `${toCalendarDate(parseCalendarDate(value)).slice(0, 7)}-01`;
}

/** January 1st of the year containing this date. */
export function startOfCalendarYear(value: string): string {
  return `${toCalendarDate(parseCalendarDate(value)).slice(0, 4)}-01-01`;
}

/**
 * Formats a calendar date for display. Forces `timeZone: "UTC"` so the viewer's own
 * zone can never shift the stored date — the browser half of the same convention.
 */
export function formatCalendarDate(
  value: Date | string,
  options: Intl.DateTimeFormatOptions = DEFAULT_FORMAT_OPTIONS,
  locale = "en-US",
): string {
  const instant = value instanceof Date ? value : parseCalendarDate(value);
  return instant.toLocaleDateString(locale, { ...options, timeZone: "UTC" });
}
