import { sumOfStitches } from "@/lib/utils/session-parts";
import type { LoggingPart, SessionPartStitches } from "@/types/session";

/** The row for stitches given to no part. */
export const NO_PART = "no-part";

/** What she typed beside each part, by part id, with `NO_PART` for the last row. */
export type PartAmounts = Record<string, string>;

const UNFINISHED_SHOWN = 3;

/** The parts she is offered before she asks for the rest: the first few unfinished ones. */
export function offeredFirst(parts: LoggingPart[]): LoggingPart[] {
  return parts.filter((part) => !part.finished).slice(0, UNFINISHED_SHOWN);
}

const stitchesIn = (text: string | undefined) => Number(text || 0);

/** A saved session as the rows show it: its split, and whatever of its total no part was given. */
export function savedAmounts(
  { stitchCount, parts }: { stitchCount: number; parts: SessionPartStitches[] },
  projectParts: LoggingPart[],
): PartAmounts {
  const listed = parts.filter(({ partId }) => projectParts.some(({ id }) => id === partId));
  const rest = stitchCount - sumOfStitches(listed);
  return {
    ...Object.fromEntries(listed.map(({ partId, stitches }) => [partId, String(stitches)])),
    [NO_PART]: rest > 0 ? String(rest) : "",
  };
}

export function totalOf(amounts: PartAmounts): number {
  return Object.values(amounts).reduce((total, text) => total + stitchesIn(text), 0);
}

export function forNoPart(amounts: PartAmounts): number {
  return stitchesIn(amounts[NO_PART]);
}

/** Gives a part what was beside no part, on top of anything typed beside it already. */
export function giveToPart(amounts: PartAmounts, partId: string): PartAmounts {
  return {
    ...amounts,
    [partId]: String(stitchesIn(amounts[partId]) + forNoPart(amounts)),
    [NO_PART]: "",
  };
}

export function hasNegative(amounts: PartAmounts): boolean {
  return Object.values(amounts).some((text) => stitchesIn(text) < 0);
}

/** The rows with an amount beside them, in the order they are listed. */
export function splitOf(amounts: PartAmounts, projectParts: LoggingPart[]): SessionPartStitches[] {
  return projectParts
    .map(({ id }) => ({ partId: id, stitches: stitchesIn(amounts[id]) }))
    .filter(({ stitches }) => stitches > 0);
}
