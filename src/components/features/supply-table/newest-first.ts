import type { SupplyRow } from "./types";

/**
 * Puts the supply added last at the top, straight under the search box, so a long list never hides
 * what was just added. Takes rows in the order they were added, which is also the order they are
 * saved in: only the screen turns them round.
 */
export function newestFirst(rows: SupplyRow[]): SupplyRow[] {
  return [...rows].reverse();
}
