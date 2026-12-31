import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/db";
import { resolveStatusFilter, type StatusGroup } from "@/lib/utils/status-groups";
import { STATS_CACHE_VOLATILE } from "./utils";
import type { ThreadInsight } from "@/types/stats";

async function computeThreadInsights(
  userId: string,
  statusGroups: StatusGroup[],
  limit: number,
): Promise<ThreadInsight[]> {
  try {
    const statusFilter = resolveStatusFilter(statusGroups);
    const project = {
      userId,
      ...(statusFilter.length > 0 ? { status: { in: statusFilter } } : {}),
    };

    const results = await prisma.projectThread.groupBy({
      by: ["threadId"],
      where: { project, notInUse: false },
      _count: { projectId: true },
      _sum: { stitchCount: true },
      orderBy: { _count: { projectId: "desc" } },
      take: limit,
    });

    if (results.length === 0) return [];

    const threadIds = results.map((r) => r.threadId);

    const [threads, countedByPart] = await Promise.all([
      prisma.thread.findMany({
        where: { id: { in: threadIds } },
        select: {
          id: true,
          colorCode: true,
          colorName: true,
          hexColor: true,
          brand: { select: { name: true } },
        },
      }),
      // Only where the project has no count of its own, which would count the same stitches twice
      prisma.projectPartThread.findMany({
        where: {
          stitchCount: { not: null },
          projectThread: {
            threadId: { in: threadIds },
            stitchCount: 0,
            notInUse: false,
            project,
          },
        },
        select: { stitchCount: true, projectThread: { select: { threadId: true } } },
      }),
    ]);

    const partStitches = new Map<string, number>();
    for (const { stitchCount, projectThread } of countedByPart) {
      const { threadId } = projectThread;
      partStitches.set(threadId, (partStitches.get(threadId) ?? 0) + (stitchCount ?? 0));
    }

    const threadMap = new Map(threads.map((t) => [t.id, t]));

    return results
      .map((r) => {
        const thread = threadMap.get(r.threadId);
        if (!thread) return null;
        return {
          threadId: r.threadId,
          brandName: thread.brand.name,
          colorCode: thread.colorCode,
          colorName: thread.colorName,
          hexColor: thread.hexColor,
          projectCount: r._count.projectId,
          totalStitches: (r._sum?.stitchCount ?? 0) + (partStitches.get(r.threadId) ?? 0),
        };
      })
      .filter((item): item is ThreadInsight => item !== null);
  } catch (error) {
    console.error("[stats] computeThreadInsights failed:", {
      userId,
      statusGroups,
      limit,
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
}

export function getThreadInsights(userId: string, statusGroups: StatusGroup[], limit = 10) {
  const cacheKey = statusGroups.length > 0 ? [...statusGroups].sort().join(",") : "all";

  return unstable_cache(
    () => computeThreadInsights(userId, statusGroups, limit),
    [`stats-thread-insights-${userId}-${cacheKey}-${limit}`],
    { tags: ["stats"], revalidate: STATS_CACHE_VOLATILE },
  )();
}
