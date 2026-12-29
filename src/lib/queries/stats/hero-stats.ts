import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/db";
import { getUserTimezone, getLocalDayBoundaries } from "./timezone";
import { STATS_CACHE_VOLATILE } from "./utils";
import {
  chartTotal,
  PART_SIZE_SELECT,
  PROJECT_PARTS_SELECT,
  UNCOUNTED,
} from "@/lib/utils/size-category";
import type { StatsHeroData } from "@/types/stats";

async function computeHeroStats(userId: string): Promise<StatsHeroData> {
  try {
    const tz = getUserTimezone(userId);
    const { todayStart, todayEnd, weekStart, monthStart, yearStart } = getLocalDayBoundaries(tz);

    const [
      today,
      week,
      month,
      year,
      lifetime,
      completedCount,
      finishedParts,
      finishedPartsThisYear,
      progress,
      countedTotal,
      uncountedCharts,
    ] = await Promise.all([
      prisma.stitchSession.aggregate({
        where: { project: { userId }, date: { gte: todayStart, lte: todayEnd } },
        _sum: { stitchCount: true },
      }),
      prisma.stitchSession.aggregate({
        where: { project: { userId }, date: { gte: weekStart } },
        _sum: { stitchCount: true },
      }),
      prisma.stitchSession.aggregate({
        where: { project: { userId }, date: { gte: monthStart } },
        _sum: { stitchCount: true },
      }),
      prisma.stitchSession.aggregate({
        where: { project: { userId }, date: { gte: yearStart } },
        _sum: { stitchCount: true },
      }),
      prisma.stitchSession.aggregate({
        where: { project: { userId } },
        _sum: { stitchCount: true, timeSpentMinutes: true },
        _count: { id: true },
      }),
      prisma.project.count({
        where: { userId, status: { in: ["FINISHED", "FFO"] } },
      }),
      prisma.projectPart.count({
        where: { project: { userId }, finishedAt: { not: null } },
      }),
      prisma.projectPart.count({
        where: {
          project: { userId },
          finishedAt: { not: null },
          finishDate: { gte: yearStart },
        },
      }),
      prisma.project.aggregate({
        where: { userId },
        _sum: { stitchesCompleted: true },
      }),
      prisma.chart.aggregate({
        where: { project: { userId } },
        _sum: { stitchCount: true },
      }),
      prisma.chart.findMany({
        where: { project: { userId }, ...UNCOUNTED },
        select: { ...PART_SIZE_SELECT, project: { select: PROJECT_PARTS_SELECT } },
      }),
    ]);

    // A sum of what is known and not a measurement, so a total that is only so far counts too.
    const uncountedTotal = uncountedCharts.reduce(
      (sum, c) => sum + chartTotal(c, c.project).count,
      0,
    );

    const loggedStitches = lifetime._sum.stitchCount ?? 0;

    return {
      stitchesToday: today._sum.stitchCount ?? 0,
      stitchesThisWeek: week._sum.stitchCount ?? 0,
      stitchesThisMonth: month._sum.stitchCount ?? 0,
      stitchesThisYear: year._sum.stitchCount ?? 0,
      totalLifetimeStitches: loggedStitches,
      totalSessions: lifetime._count.id,
      totalTimeMinutes: lifetime._sum.timeSpentMinutes ?? 0,
      projectsCompleted: completedCount,
      partsFinished: finishedParts,
      partsFinishedThisYear: finishedPartsThisYear,
      untrackedStitches: Math.max(0, (progress._sum.stitchesCompleted ?? 0) - loggedStitches),
      collectionTotalStitches: (countedTotal._sum?.stitchCount ?? 0) + uncountedTotal,
    };
  } catch (error) {
    console.error("[stats] computeHeroStats failed:", {
      userId,
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
}

/**
 * The number in the key is the answer's shape: raise it whenever `StatsHeroData` gains a field. A
 * cached answer outlives a deploy, so under the old key the page would read one without the field.
 */
export function getHeroStats(userId: string) {
  return unstable_cache(() => computeHeroStats(userId), [`stats-hero-2-${userId}`], {
    tags: ["stats"],
    revalidate: STATS_CACHE_VOLATILE,
  })();
}
