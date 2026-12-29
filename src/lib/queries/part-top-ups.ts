import type { Prisma } from "@/generated/prisma/client";
import { getUserTimezone } from "@/lib/queries/stats/timezone";
import { PARTS_ORDER } from "@/lib/utils/logging-parts";
import { partTopUps, type TopUpPart } from "@/lib/utils/part-top-ups";
import { PART_SIZE_SELECT } from "@/lib/utils/size-category";

/** What a project's top-ups are worked out from, beside its sessions. */
export const TOP_UP_SELECT = {
  id: true,
  userId: true,
  startingStitches: true,
  parts: {
    orderBy: PARTS_ORDER,
    select: { id: true, finishedAt: true, finishDate: true, ...PART_SIZE_SELECT },
  },
} satisfies Prisma.ProjectSelect;

interface TopUpProjectRow {
  id: string;
  userId: string;
  startingStitches: number;
  parts: TopUpPart[];
}

/**
 * The top-up of every finished part of these projects, by part id (`partTopUps` has the rule). Pass
 * only projects already read as hers. A project with nothing finished has its sessions left unread.
 */
export async function loadTopUps(
  client: Pick<Prisma.TransactionClient, "stitchSession">,
  projects: TopUpProjectRow[],
): Promise<Map<string, number>> {
  const withFinished = new Map(
    projects
      .filter(({ parts }) => parts.some(({ finishedAt }) => finishedAt !== null))
      .map((project) => [project.id, project]),
  );
  if (withFinished.size === 0) return new Map();

  const sessions = await client.stitchSession.findMany({
    where: { projectId: { in: [...withFinished.keys()] } },
    select: {
      projectId: true,
      date: true,
      stitchCount: true,
      parts: { select: { partId: true, stitches: true } },
    },
  });
  const byProject = Map.groupBy(sessions, ({ projectId }) => projectId);

  return new Map(
    [...withFinished.values()].flatMap(({ id, userId, startingStitches, parts }) => [
      ...partTopUps({
        startingStitches,
        parts,
        sessions: byProject.get(id) ?? [],
        timeZone: getUserTimezone(userId),
      }),
    ]),
  );
}
