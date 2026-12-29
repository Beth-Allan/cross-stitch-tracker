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
export function nextPartName(lastName: string): string {
  const month = MONTHS.findIndex((name) => name === lastName);
  if (month !== -1) return MONTHS[(month + 1) % MONTHS.length];

  const numbered = /^(.*\S\s+)(\d{1,6})$/.exec(lastName);
  return numbered ? `${numbered[1]}${Number(numbered[2]) + 1}` : "";
}

/**
 * Only the letters and digits, in one case, with accents dropped: a Mac spells them its own way. Two
 * numbers side by side keep a space, or "Part 1 (2)" would read as Part 12.
 */
const lettersAndDigits = (text: string) =>
  text
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/(?<!\d) | (?!\d)/g, "");

/** Whether a file's name holds a part's, and not as a piece of a longer number. */
function namesPart(filename: string, partName: string): boolean {
  if (partName === "") return false;
  const before = /^\d/.test(partName) ? "(?<!\\d)" : "";
  return new RegExp(`${before}${partName}(?!\\d)`, "u").test(filename);
}

/**
 * For each part, the place in `filenames` of the one file that names it, or null. A file that could
 * be two parts', or a part two files name, is left for her to pick.
 */
export function guessPartFiles(partNames: string[], filenames: string[]): (number | null)[] {
  const parts = partNames.map(lettersAndDigits);
  const partOfFile = filenames.map((filename) => {
    const file = lettersAndDigits(filename.replace(/\.[^.]*$/, ""));
    const named = parts.flatMap((name, index) => (namesPart(file, name) ? [index] : []));
    // "Flower Border" is not also "Flower"
    const longest = named.filter(
      (index) =>
        !named.some(
          (other) => parts[other] !== parts[index] && parts[other].includes(parts[index]),
        ),
    );
    return longest.length === 1 ? longest[0] : null;
  });

  return parts.map((_, part) => {
    const file = partOfFile.indexOf(part);
    return file !== -1 && file === partOfFile.lastIndexOf(part) ? file : null;
  });
}
