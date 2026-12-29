import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { loadTopUps, TOP_UP_SELECT } from "@/lib/queries/part-top-ups";

/**
 * Makes a second write to the same project wait for this one to finish, so neither works from what
 * the other is about to change.
 *
 * Safe as raw SQL: the id is a bound parameter, and every caller has checked the project is hers.
 */
export async function holdProject(
  tx: Pick<Prisma.TransactionClient, "$queryRaw">,
  projectId: string,
): Promise<void> {
  await tx.$queryRaw`SELECT "id" FROM "Project" WHERE "id" = ${projectId} FOR NO KEY UPDATE`;
}

/**
 * Works a project's completed stitches out again: starting stitches, every session, and what its
 * finished parts are topped up by.
 */
async function recalculateProgress(
  tx: Prisma.TransactionClient,
  projectId: string,
): Promise<number> {
  const [aggregation, project] = await Promise.all([
    tx.stitchSession.aggregate({ where: { projectId }, _sum: { stitchCount: true } }),
    tx.project.findUnique({ where: { id: projectId }, select: TOP_UP_SELECT }),
  ]);
  const topUps = project ? await loadTopUps(tx, [project]) : new Map<string, number>();

  const { stitchesCompleted } = await tx.project.update({
    where: { id: projectId },
    data: {
      stitchesCompleted:
        (project?.startingStitches ?? 0) +
        (aggregation._sum.stitchCount ?? 0) +
        [...topUps.values()].reduce((sum, topUp) => sum + topUp, 0),
    },
  });
  return stitchesCompleted;
}

/**
 * Runs a write that moves a project's completed stitches, then works them out again, all in one
 * transaction: any session write, a part finished, unfinished, resized or removed, and a chart's
 * edit, which holds its starting stitches. Returns what the write returned, and the project's new
 * figure.
 *
 * The project is held before anything is written. Every write that takes its rows in that order can
 * only wait for another, never lock against it. It lives outside the action files because an export
 * from one of those is an address anyone can call.
 */
export async function writeThenRecalculate<Result>(
  projectId: string,
  write: (tx: Prisma.TransactionClient) => Promise<Result>,
): Promise<{ result: Result; progress: number }> {
  return prisma.$transaction(async (tx) => {
    await holdProject(tx, projectId);
    const result = await write(tx);
    return { result, progress: await recalculateProgress(tx, projectId) };
  });
}
