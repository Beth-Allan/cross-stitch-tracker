import { calculateProgressPercent } from "@/lib/utils/progress";
import type { SupplyRollup } from "@/types/supplies";

/** What a project needs of one supply and what is in hand, whichever junction table it is in. */
export type SupplyLine = {
  quantityRequired: number | null;
  quantityAcquired: number;
};

/**
 * Whether a supply line still has something to buy.
 *
 * An unknown need (`null`, THR-011) is always still to buy, and the null check has to be said out
 * loud: JS calls both `acquired < null` false and `acquired >= null` true, so a bare comparison
 * would drop the line off the shopping list. The SQL counterpart is the shortfall read in
 * `lib/queries/project-supplies.ts`.
 */
export function isStillToBuy(line: SupplyLine): boolean {
  return line.quantityRequired === null || line.quantityAcquired < line.quantityRequired;
}

/**
 * How kitted a project is, as a whole-number percentage (KIT-005): every supply line and the
 * fabric are one item of equal weight, and a part-bought line counts in proportion.
 *
 * With no supplies recorded it is 0%, fabric or not (KIT-004). A line whose need is unknown is one
 * of the items and adds nothing until its need is known (KIT-007). It reads 100% only when nothing
 * is missing, which `calculateProgressPercent` guarantees.
 *
 * It informs the Kitted status and never sets it (KIT-006).
 */
export function calculateKittingPercent(supplies: SupplyRollup, hasFabric: boolean): number {
  if (supplies.count === 0) return 0;
  return calculateProgressPercent(supplies.inHand + (hasFabric ? 1 : 0), supplies.count + 1);
}
