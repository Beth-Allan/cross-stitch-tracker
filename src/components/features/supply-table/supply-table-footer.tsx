interface SupplyTableFooterProps {
  threadCount: number;
  beadCount: number;
  specialtyCount: number;
  totalSkeinsNeeded: number;
  totalItemsNeeded: number;
  /** Thread colours whose need is unknown — left out of both totals, never counted as 0. */
  unknownNeedCount: number;
  /** Set while some need may still grow, which the total then may too */
  isSoFar?: boolean;
  /** The shared list counts what is on it, and says whom a new colour counts for */
  isShared?: boolean;
  /** On a shared project's own table, what the shared list holds: the counts are then out of it */
  sharedList?: { supplies: number; isMixed: boolean };
}

export function SupplyTableFooter({
  threadCount,
  beadCount,
  specialtyCount,
  totalSkeinsNeeded,
  totalItemsNeeded,
  unknownNeedCount,
  isSoFar = false,
  isShared = false,
  sharedList,
}: SupplyTableFooterProps) {
  const totalCount = threadCount + beadCount + specialtyCount;
  // "Colours" and "skeins" describe threads alone, so a table with no thread reads as a mixed one
  const added = isShared ? "" : " added";
  const isMixed = totalCount > 0 && (threadCount === 0 || beadCount + specialtyCount > 0);

  return (
    <div className="border-border text-muted-foreground flex items-center justify-between gap-3 border-t px-4 py-3 text-sm">
      <div className="flex flex-wrap items-center gap-x-4">
        <span>
          {sharedList
            ? `${totalCount} of ${sharedList.supplies} shared ${nounFor(sharedList.supplies, sharedList.isMixed)}`
            : `${totalCount} ${nounFor(totalCount, isMixed)}${added}`}
        </span>
        <span>
          {totalLabel(isMixed, totalSkeinsNeeded, totalItemsNeeded, unknownNeedCount, isSoFar)}
        </span>
      </div>
      <span className="text-muted-foreground/70 text-right text-xs">
        {isShared
          ? "A new colour counts for every project"
          : "Enter add · Tab override · Esc clear"}
      </span>
    </div>
  );
}

function nounFor(count: number, isMixed: boolean): string {
  if (isMixed) return count === 1 ? "supply" : "supplies";
  return count === 1 ? "colour" : "colours";
}

function totalLabel(
  isMixed: boolean,
  totalSkeinsNeeded: number,
  totalItemsNeeded: number,
  unknownNeedCount: number,
  isSoFar: boolean,
): string {
  const needed = isMixed
    ? `${totalItemsNeeded} items needed`
    : `${totalSkeinsNeeded} skeins needed`;
  const known = isSoFar ? `${needed} so far` : needed;
  if (unknownNeedCount === 0) return `Total: ${known}`;
  // Every known need is at least 1, so a known total of 0 means nothing is known
  if ((isMixed ? totalItemsNeeded : totalSkeinsNeeded) === 0) return "Total: Unknown";
  const colours = unknownNeedCount === 1 ? "colour" : "colours";
  return `Total: ${known}, plus ${unknownNeedCount} ${colours} unknown`;
}
