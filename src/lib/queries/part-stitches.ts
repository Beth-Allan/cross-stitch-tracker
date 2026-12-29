import { prisma } from "@/lib/db";
import { loadTopUps } from "@/lib/queries/part-top-ups";
import { getUserTimezone } from "@/lib/queries/stats/timezone";
import { finishDay, type TopUpPart } from "@/lib/utils/part-top-ups";

/**
 * Loads what each part's sessions gave it, and returns the step that adds the figure to a list of
 * them, so the parts of many projects take one query between them. Added up in the database, so
 * the answer does not grow with every session logged. Another user's part reads 0.
 */
export async function loadPartStitches(userId: string, parts: { id: string }[]) {
  const partIds = [...new Set(parts.map(({ id }) => id))];
  const sums =
    partIds.length === 0
      ? []
      : await prisma.stitchSessionPart.groupBy({
          by: ["partId"],
          where: { partId: { in: partIds }, part: { project: { userId } } },
          _sum: { stitches: true },
        });
  const stitched = new Map(sums.map(({ partId, _sum }) => [partId, _sum.stitches ?? 0]));

  return <Part extends { id: string }>(some: Part[]) =>
    some.map((part) => ({ ...part, stitched: stitched.get(part.id) ?? 0 }));
}

/**
 * `loadPartStitches` for whole projects, with what each finished part counts beyond its sessions
 * beside it and the day it counts as finished. The step it returns adds them to one project's
 * parts. Pass only projects already read as hers.
 */
export async function loadPartFigures(userId: string, projects: Parameters<typeof loadTopUps>[1]) {
  const [withStitches, topUps] = await Promise.all([
    loadPartStitches(
      userId,
      projects.flatMap(({ parts }) => parts),
    ),
    loadTopUps(prisma, projects),
  ]);

  const timeZone = getUserTimezone(userId);
  return <Part extends TopUpPart>(parts: Part[]) =>
    withStitches(parts).map((part) => ({
      ...part,
      untracked: topUps.get(part.id) ?? 0,
      finishDay: finishDay(part, timeZone),
    }));
}
