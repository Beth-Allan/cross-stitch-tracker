import type { Prisma } from "@/generated/prisma/client";
import type { LoggingPart } from "@/types/session";
import { PART_SIZE_SELECT, partSize, type SizeFigures } from "./size-category";

/** The parts' own order. The place is not unique, so ties are settled down to the id. */
export const PARTS_ORDER = [
  { sortOrder: "asc" },
  { createdAt: "asc" },
  { id: "asc" },
] satisfies Prisma.ProjectPartOrderByWithRelationInput[];

/**
 * What `lastStitchedPart` reads of a part. The newest session is enough: when parts shared the
 * newest one of all, it is the newest of each of them.
 */
export const STITCHED_PART_SELECT = {
  id: true,
  name: true,
  finishedAt: true,
  sessions: {
    orderBy: [
      { session: { date: "desc" } },
      { session: { createdAt: "desc" } },
      { session: { id: "desc" } },
    ],
    take: 1,
    select: { stitches: true, session: { select: { id: true, date: true, createdAt: true } } },
  },
} satisfies Prisma.ProjectPartSelect;

/** What `loadPartFigures` works from, and the most a screen that lists parts reads of each. */
export const PART_FIGURES_SELECT = {
  ...STITCHED_PART_SELECT,
  finishDate: true,
  ...PART_SIZE_SELECT,
} satisfies Prisma.ProjectPartSelect;

export type StitchedPart = Prisma.ProjectPartGetPayload<{ select: typeof STITCHED_PART_SELECT }>;

type NewestSession = StitchedPart["sessions"][number];

function isStitchedAfter(a: NewestSession, b: NewestSession): boolean {
  const byDate = a.session.date.getTime() - b.session.date.getTime();
  if (byDate !== 0) return byDate > 0;
  const byLogged = a.session.createdAt.getTime() - b.session.createdAt.getTime();
  if (byLogged !== 0) return byLogged > 0;
  if (a.session.id !== b.session.id) return a.session.id > b.session.id;
  return a.stitches > b.stitches;
}

/**
 * The last part stitched: the unfinished part named by the newest session that names one, or null.
 * A shared session means the part with the most stitches in it, and on a tie the earlier in the
 * parts' order, which `parts` must come in. Every screen that says "last stitched" asks here.
 */
export function lastStitchedPart<Part extends StitchedPart>(parts: Part[]): Part | null {
  let last: { part: Part; newest: NewestSession } | null = null;
  for (const part of parts) {
    const newest = part.sessions[0];
    if (part.finishedAt !== null || !newest) continue;
    if (!last || isStitchedAfter(newest, last.newest)) last = { part, newest };
  }
  return last?.part ?? null;
}

/**
 * A project's parts as the logging box lists them: the last one stitched, the other unfinished
 * ones in order, then the finished.
 */
export function partsForLogging(
  parts: (StitchedPart &
    SizeFigures & { stitched: number; untracked: number; finishDay: string | null })[],
): LoggingPart[] {
  const last = lastStitchedPart(parts);
  const unfinished = parts.filter((part) => part.finishedAt === null && part !== last);
  const finished = parts.filter((part) => part.finishedAt !== null);

  return [...(last ? [last] : []), ...unfinished, ...finished].map((part) => ({
    id: part.id,
    name: part.name,
    finished: part.finishedAt !== null,
    stitched: part.stitched,
    untracked: part.untracked,
    finishDay: part.finishDay,
    size: partSize(part).count,
    stitchCount: part.stitchCount,
  }));
}
