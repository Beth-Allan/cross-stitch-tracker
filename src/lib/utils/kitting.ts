import { calculateProgressPercent } from "@/lib/utils/progress";
import type { ProjectSupplies, SupplyRollup } from "@/types/supplies";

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
 * Whether nothing on a project's supply list is still to buy. An empty list is not ready: it means
 * the list is unknown, not that nothing is needed (KIT-004). A formal kit comes with its floss, so
 * only its beads and specialty items can hold it back (KIT-008).
 */
export function areSuppliesReady(
  supplies: Record<keyof ProjectSupplies, SupplyLine[]>,
  isFormalKit: boolean,
): boolean {
  const beadsAndSpecialty = [...supplies.beads, ...supplies.specialty];
  if (isFormalKit) return !beadsAndSpecialty.some(isStillToBuy);

  const lines = [...supplies.threads, ...beadsAndSpecialty];
  return lines.length > 0 && !lines.some(isStillToBuy);
}

/**
 * How kitted a project is, as a whole-number percentage (KIT-005): every supply line and the
 * fabric are one item of equal weight, and a part-bought line counts in proportion.
 *
 * With no supplies recorded it is 0%, fabric or not (KIT-004). A line whose need is unknown is one
 * of the items and adds nothing until its need is known (KIT-007). It reads 100% only when nothing
 * is missing, which `calculateProgressPercent` guarantees, and 0% only when nothing counts as in
 * hand: a kit that has been started never rounds down to "Not kitted".
 *
 * It informs the Kitted status and never sets it (KIT-006). A formal kit has a rule of its own,
 * `calculateFormalKitPercent`.
 */
export function calculateKittingPercent(supplies: SupplyRollup, hasFabric: boolean): number {
  if (supplies.count === 0) return 0;
  const itemsInHand = supplies.inHand + (hasFabric ? 1 : 0);
  if (itemsInHand === 0) return 0;
  return Math.max(1, calculateProgressPercent(itemsInHand, supplies.count + 1));
}

/**
 * How kitted a formal kit is. It comes with its fabric and its floss (KIT-008), so the fabric and
 * every listed thread are in hand whatever was recorded against them, and with nothing listed it is
 * 100%. A listed bead or specialty item counts as it does on any project (KIT-005).
 */
export function calculateFormalKitPercent({ threads, beads, specialty }: ProjectSupplies): number {
  const fabricAndFloss = 1 + threads.count;
  const itemsInHand = fabricAndFloss + beads.inHand + specialty.inHand;
  const items = fabricAndFloss + beads.count + specialty.count;
  return Math.max(1, calculateProgressPercent(itemsInHand, items));
}
