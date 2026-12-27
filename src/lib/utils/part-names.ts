export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;
export type Month = (typeof MONTHS)[number];

export const NAME_PATTERNS = ["Months", "Part 1, 2, 3", "My own"] as const;
export type NamePattern = (typeof NAME_PATTERNS)[number];

/** The name a pattern gives the part at `index`, counted from 0. Blank where she names her own. */
export function patternName(pattern: NamePattern, index: number, startMonth: Month): string {
  if (pattern === "Months") return MONTHS[(MONTHS.indexOf(startMonth) + index) % MONTHS.length];
  if (pattern === "Part 1, 2, 3") return `Part ${index + 1}`;
  return "";
}

/**
 * The name that carries on from the last part's: the month after, or the number after. Blank when
 * the last name follows no pattern, since any guess would be one she has to clear.
 */
export function nextPartName(lastName: string | undefined): string {
  if (lastName === undefined) return "Part 1";

  const month = MONTHS.findIndex((name) => name === lastName);
  if (month !== -1) return MONTHS[(month + 1) % MONTHS.length];

  const numbered = /^(.*\S\s+)(\d{1,6})$/.exec(lastName);
  return numbered ? `${numbered[1]}${Number(numbered[2]) + 1}` : "";
}
