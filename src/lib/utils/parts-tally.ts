import type { ProjectStatus } from "@/generated/prisma/client";

/**
 * How many of a project's parts are finished, to go and still to come. They count against the
 * number she expects, or the parts entered where she gave none or more are in than she expected,
 * so no figure goes below 0.
 */
export function partsTally(parts: { finishedAt: Date | null }[], partsExpected: number | null) {
  const all = allParts(parts, partsExpected);
  const finished = parts.filter(({ finishedAt }) => finishedAt !== null).length;
  return { finished, all, toGo: all - finished, toCome: all - parts.length };
}

const allParts = (parts: unknown[], partsExpected: number | null) =>
  Math.max(partsExpected ?? 0, parts.length);

/** Counts a project's finished parts in the query that reads the project, as `_count.parts`. */
export const FINISHED_PARTS_COUNT = { parts: { where: { finishedAt: { not: null } } } } as const;

/**
 * "2 of 12 parts finished", for a card that lists a project being stitched or on hold. Null on any
 * other status and for a project without parts. `_count.parts` is `FINISHED_PARTS_COUNT`.
 */
export function partsFinishedLine(project: {
  status: ProjectStatus;
  partsExpected: number | null;
  parts: unknown[];
  _count: { parts: number };
}): string | null {
  const started = project.status === "IN_PROGRESS" || project.status === "ON_HOLD";
  if (!started || project.parts.length === 0) return null;
  const all = allParts(project.parts, project.partsExpected);
  return `${project._count.parts} of ${all} ${all === 1 ? "part" : "parts"} finished`;
}

/** "12 parts", or "3 of 12 parts in" while fewer are in than she expects. Null without parts. */
export function partsInLine({
  partsExpected,
  parts,
}: {
  partsExpected: number | null;
  parts: unknown[];
}): string | null {
  if (parts.length === 0) return null;
  const all = allParts(parts, partsExpected);
  if (parts.length < all) return `${parts.length} of ${all} parts in`;
  return `${all} ${all === 1 ? "part" : "parts"}`;
}
