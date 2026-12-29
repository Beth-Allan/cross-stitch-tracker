import type { Prisma } from "@/generated/prisma/client";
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
 * finished parts are topped up by. Every write that moves one of those calls this last, inside its
 * own transaction: any session write, and a part finished, unfinished, resized or removed.
 *
 * Returns the new figure. It lives outside the action files because an export from one of those
 * is an address anyone can call.
 */
export async function recalculateProgress(
  tx: Prisma.TransactionClient,
  projectId: string,
): Promise<number> {
  await holdProject(tx, projectId);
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
