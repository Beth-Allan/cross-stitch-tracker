/**
 * A fixed locale, so the server and the browser sort one list the same way: the Supplies table
 * renders in both.
 */
const naturalOrder = new Intl.Collator("en", { numeric: true });

/**
 * Natural sort comparator for color/product codes.
 *
 * Codes are stored as strings but mostly start with a number (310, 3761), some with a finish
 * suffix (Kreinik's 002HL, 002V), and a few are text only (Blanc, Ecru). Prisma's orderBy sorts
 * alphabetically, producing 334, 3761, 500 instead of 334, 500, 3761.
 *
 * Sort order: codes that start with a number first, by that number, a suffixed code straight
 * after its own number (002, 002HL, 002V, 100); then every other code alphabetically. Two
 * spellings of one number (01, 1) compare equal to the collator, so plain text order settles them
 * rather than the order the rows arrived in.
 */
export function naturalSortByCode(a: string, b: string): number {
  const aStartsWithNumber = /^\d/.test(a);
  if (aStartsWithNumber !== /^\d/.test(b)) return aStartsWithNumber ? -1 : 1;

  return naturalOrder.compare(a, b) || (a < b ? -1 : a > b ? 1 : 0);
}
