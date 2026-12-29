import type { ProjectStatus } from "@/generated/prisma/client";
import { calculateProgressPercent } from "@/lib/utils/progress";
import { FINISHED_STATUSES } from "@/lib/utils/series-progress";
import type { ProjectSupplies, SupplyRollup } from "@/types/supplies";

/** What a project needs of one supply and what is in hand, whichever junction table it is in. */
export type SupplyLine = {
  quantityRequired: number | null;
  quantityAcquired: number;
  /** Set while the need is only what its counted parts come to (`colourStitches`) */
  soFar?: string | null;
};

/**
 * Whether a supply line still has something to buy.
 *
 * An unknown need (`null`, THR-011) is always still to buy, and the null check has to be said out
 * loud: JS calls both `acquired < null` false and `acquired >= null` true, so a bare comparison
 * would drop the line off the shopping list. A need that is only so far is still to buy too,
 * whatever is in hand, because more may be needed. The SQL counterpart is the shortfall read in
 * `lib/queries/project-supplies.ts`.
 */
export function isStillToBuy(line: SupplyLine): boolean {
  return !hasCeiling(line) || line.quantityAcquired < line.quantityRequired;
}

/** Whether a line's need is a final figure: only then can too much be bought for it. */
export function hasCeiling<Line extends Pick<SupplyLine, "quantityRequired" | "soFar">>(
  line: Line,
): line is Line & { quantityRequired: number } {
  return line.quantityRequired !== null && !line.soFar;
}

/** One junction's lines, or the figures already rolled up from them. */
type ListedSupplies = SupplyLine[] | Pick<SupplyRollup, "count" | "allFulfilled">;

function readiness(listed: ListedSupplies) {
  if (!Array.isArray(listed)) return listed;
  return { count: listed.length, allFulfilled: !listed.some(isStillToBuy) };
}

/**
 * Whether nothing on a project's supply list is still to buy. An empty list is not ready: it means
 * the list is unknown, not that nothing is needed (KIT-004). A formal kit comes with its floss, so
 * only its beads and specialty items can hold it back (KIT-008).
 */
export function areSuppliesReady(
  supplies: Record<keyof ProjectSupplies, ListedSupplies>,
  isFormalKit: boolean,
): boolean {
  const threads = readiness(supplies.threads);
  const beads = readiness(supplies.beads);
  const specialty = readiness(supplies.specialty);

  const beadsAndSpecialtyReady = beads.allFulfilled && specialty.allFulfilled;
  if (isFormalKit) return beadsAndSpecialtyReady;

  const listed = threads.count + beads.count + specialty.count;
  return listed > 0 && threads.allFulfilled && beadsAndSpecialtyReady;
}

/**
 * Whether "Kit up first" means anything on a project: it is not finished, and something it needs is
 * not in hand, by the same rules that make the kitting percentage read 100% (KIT-004, KIT-005,
 * KIT-008). The saved mark is ignored otherwise, never cleared, so it counts again if a supply is
 * added.
 */
export function canKitUpFirst(project: {
  status: ProjectStatus;
  isFormalKit: boolean;
  hasFabric: boolean;
  supplies: Record<keyof ProjectSupplies, ListedSupplies>;
}): boolean {
  if (FINISHED_STATUSES.has(project.status)) return false;
  const fabricReady = project.isFormalKit || project.hasFabric;
  return !(fabricReady && areSuppliesReady(project.supplies, project.isFormalKit));
}

/**
 * How kitted a project is, as a whole-number percentage (KIT-005): every supply line and the
 * fabric are one item of equal weight, and a part-bought line counts in proportion.
 *
 * With no supplies recorded it is 0%, fabric or not (KIT-004). A line whose need is unknown is one
 * of the items and adds nothing until its need is known (KIT-007), and so is a thread whose need is
 * only so far (KIT-009). It reads 100% only when nothing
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
