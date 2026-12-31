import type { SharedFigures } from "@/types/shared-projects";

/** One project's line for a supply it shares, as a have is recorded on it. */
export interface LineWithHave {
  id: string;
  /** The need its own project shows; null is unknown */
  ownNeed: number | null;
  have: number;
  /** Unticked: it takes none while a ticked line exists, and is the last drawn down */
  notInUse: boolean;
  /** Set while its need may still grow */
  soFar: string | null;
}

/**
 * The most she can have of a shared supply: what the projects need between them, and never less
 * than what is in hand already. There is no limit while that need is unknown or may still grow, nor
 * for a supply no project is ticked for.
 */
export function mostToHave(
  lines: Pick<LineWithHave, "notInUse">[],
  { need, have, soFar }: Pick<SharedFigures, "need" | "have" | "soFar">,
): number {
  const isUsed = lines.some(({ notInUse }) => !notInUse);
  if (!isUsed || need === null || soFar.length > 0) return Infinity;
  return Math.max(need, have);
}

/**
 * Which lines change, and to what, for the projects to have this many between them. More fills each
 * line to its own need, in order, and what is left over goes to the first line with no final need,
 * else to the first line. Fewer works back the same way.
 */
export function shareOut(lines: LineWithHave[], total: number): Map<string, number> {
  const change = total - lines.reduce((sum, { have }) => sum + have, 0);
  return change > 0 ? add(lines, change) : takeBack(lines, -change);
}

function add(lines: LineWithHave[], added: number): Map<string, number> {
  const ticked = lines.filter(({ notInUse }) => !notInUse);
  const takers = ticked.length > 0 ? ticked : lines;
  const haves = new Map<string, number>();
  let left = added;

  for (const { id, ownNeed, have } of takers) {
    const share = Math.min((ownNeed ?? 0) - have, left);
    if (share <= 0) continue;
    haves.set(id, have + share);
    left -= share;
  }

  const last = takers.find(({ ownNeed, soFar }) => ownNeed === null || soFar) ?? takers[0];
  if (last && left > 0) haves.set(last.id, (haves.get(last.id) ?? last.have) + left);
  return haves;
}

function takeBack(lines: LineWithHave[], removed: number): Map<string, number> {
  const ticked = lines.filter(({ notInUse }) => !notInUse).toReversed();
  const unticked = lines.filter(({ notInUse }) => notInUse).toReversed();
  const haves = new Map<string, number>();
  let left = removed;
  const drawDown = ({ id, have }: LineWithHave, downTo: number) => {
    const holds = haves.get(id) ?? have;
    const share = Math.min(holds - downTo, left);
    if (share <= 0) return;
    haves.set(id, holds - share);
    left -= share;
  };

  for (const line of ticked) drawDown(line, line.ownNeed ?? 0);
  for (const line of [...ticked, ...unticked]) drawDown(line, 0);
  return haves;
}
