import { currentCalendarDate, toCalendarDate } from "./calendar-date";
import { partSize, type SizeFigures } from "./size-category";

export interface TopUpPart extends SizeFigures {
  id: string;
  finishedAt: Date | null;
  finishDate: Date | null;
}

export interface TopUpSession {
  date: Date;
  stitchCount: number;
  parts: { partId: string; stitches: number }[];
}

interface TopUpProject {
  startingStitches: number;
  /** In the parts' own order, which settles parts finished on one day at one moment. */
  parts: TopUpPart[];
  sessions: TopUpSession[];
  timeZone: string;
}

/** The day a part was finished: the date she gave, or the day she marked it when that is blank. */
export function finishDay({ finishedAt, finishDate }: TopUpPart, timeZone: string): string | null {
  if (!finishedAt) return null;
  return finishDate ? toCalendarDate(finishDate) : currentCalendarDate(timeZone, finishedAt);
}

/**
 * The stitches each finished part counts beyond its sessions, by part id (SES-011: finished means
 * finished). A part with none is left out.
 *
 * She may have logged those stitches without saying which part they were for, so what could already
 * be them comes off first: starting stitches, and, up to the finish day, stitches given to no part
 * and whatever a part was logged past its size. Each of those is used once, by the parts in the
 * order they were finished. One sum over all the parts would be simpler and wrong: stitches logged
 * after a finish would then eat into its top-up.
 */
export function partTopUps({
  startingStitches,
  parts,
  sessions,
  timeZone,
}: TopUpProject): Map<string, number> {
  const loggedTo = (partId: string, upTo: string | null) =>
    sessions.reduce((total, { date, parts: given }) => {
      if (upTo !== null && toCalendarDate(date) > upTo) return total;
      return total + (given.find((split) => split.partId === partId)?.stitches ?? 0);
    }, 0);

  const mayAlreadyCover = (day: string) => {
    const forNoPart = sessions
      .filter(({ date }) => toCalendarDate(date) <= day)
      .reduce(
        (total, { stitchCount, parts: given }) =>
          total + stitchCount - given.reduce((sum, { stitches }) => sum + stitches, 0),
        0,
      );
    const pastTheirSize = parts.reduce((total, part) => {
      const size = partSize(part).count;
      return size === 0 ? total : total + Math.max(0, loggedTo(part.id, day) - size);
    }, 0);
    return startingStitches + forNoPart + pastTheirSize;
  };

  const inFinishOrder = parts
    .flatMap((part) => {
      const day = finishDay(part, timeZone);
      return day === null ? [] : [{ part, day, markedAt: part.finishedAt?.getTime() ?? 0 }];
    })
    .sort((a, b) => a.day.localeCompare(b.day) || a.markedAt - b.markedAt);

  const topUps = new Map<string, number>();
  let used = 0;
  for (const { part, day } of inFinishOrder) {
    const shortfall = Math.max(0, partSize(part).count - loggedTo(part.id, null));
    if (shortfall === 0) continue;

    const covered = Math.min(shortfall, mayAlreadyCover(day) - used);
    used += covered;
    if (shortfall > covered) topUps.set(part.id, shortfall - covered);
  }
  return topUps;
}
