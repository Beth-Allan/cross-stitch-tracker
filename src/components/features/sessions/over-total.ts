import { formatNumber } from "@/lib/utils/format-number";
import { topUpSize } from "@/lib/utils/part-top-ups";
import type { LoggingPart } from "@/types/session";

/** One thing a save takes past 100%: a part, or the project itself. */
export interface OverTotal {
  name: string;
  isProject: boolean;
  projected: number;
  total: number;
}

/**
 * The part past its own size, or null when it stays within it or has none. `alreadyGiven` is what
 * the sessions being saved had given it before, which its figure already counts.
 */
export function partPastSize(
  part: LoggingPart,
  { alreadyGiven, stitches }: { alreadyGiven: number; stitches: number },
): OverTotal | null {
  const projected = part.stitched - alreadyGiven + stitches;
  if (part.size <= 0 || projected <= part.size) return null;
  return { name: part.name, isProject: false, projected, total: part.size };
}

/** One part a save names, or named before: what the session had given it and now gives it. */
export interface PartChange {
  part: LoggingPart;
  alreadyGiven: number;
  stitches: number;
}

const pastCount = (part: LoggingPart, stitched: number) =>
  topUpSize(part) > 0 ? Math.max(0, stitched - topUpSize(part)) : 0;

/**
 * How far a project's top-ups move when a session is saved, which its figure moves by too
 * (`partTopUps` has the rule). Stitches logged to a finished part fill its top-up in before they
 * add anything, and stitches taken off it are topped up again. Then stitches given to no part, or
 * past a part's count, may be the ones a part finished on or after that day was topped up by.
 */
export function topUpChange(
  parts: LoggingPart[],
  { date, forNoPart, changes }: { date: string; forNoPart: number; changes: PartChange[] },
): number {
  const changeOf = (part: LoggingPart) => {
    const change = changes.find((candidate) => candidate.part.id === part.id);
    return { alreadyGiven: change?.alreadyGiven ?? 0, stitches: change?.stitches ?? 0 };
  };
  const stitchedAfter = (part: LoggingPart) => {
    const { alreadyGiven, stitches } = changeOf(part);
    return part.stitched - alreadyGiven + stitches;
  };
  const topUpAfter = (part: LoggingPart) => {
    if (!part.finished) return 0;
    const { alreadyGiven, stitches } = changeOf(part);
    const shortfall = Math.max(0, topUpSize(part) - stitchedAfter(part));
    return Math.min(Math.max(0, part.untracked + alreadyGiven - stitches), shortfall);
  };
  const sum = (figure: (part: LoggingPart) => number, some = parts) =>
    some.reduce((total, part) => total + figure(part), 0);

  const mayCover =
    Math.max(0, forNoPart) +
    sum((part) =>
      Math.max(0, pastCount(part, stitchedAfter(part)) - pastCount(part, part.stitched)),
    );
  const coverable = sum(
    topUpAfter,
    parts.filter(({ finishDay }) => finishDay !== null && date <= finishDay),
  );
  return sum(topUpAfter) - Math.min(mayCover, coverable) - sum(({ untracked }) => untracked);
}

/** What the logging box and the give-to-a-part bar both say before they ask. */
export function overTotalText(overTotals: OverTotal[]): string {
  return overTotals
    .map(
      ({ name, projected, total }) =>
        `This takes ${name} past 100% — ${formatNumber(projected)} of ${formatNumber(total)} stitches.`,
    )
    .join(" ");
}
