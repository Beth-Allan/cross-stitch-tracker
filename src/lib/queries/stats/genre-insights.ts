import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/db";
import { resolveStatusFilter, type StatusGroup } from "@/lib/utils/status-groups";
import { STATS_CACHE_VOLATILE } from "./utils";
import type { GenreInsight } from "@/types/stats";

async function computeGenreInsights(
  userId: string,
  statusGroups: StatusGroup[],
  limit: number,
): Promise<GenreInsight[]> {
  try {
    const statusFilter = resolveStatusFilter(statusGroups);

    const projects = await prisma.project.findMany({
      where: {
        userId,
        stitchesCompleted: { gt: 0 },
        chart: { genres: { some: {} } },
        ...(statusFilter.length > 0 ? { status: { in: statusFilter } } : {}),
      },
      select: {
        stitchesCompleted: true,
        chart: { select: { genres: { select: { id: true, name: true } } } },
      },
    });

    if (projects.length === 0) return [];

    const genreMap = new Map<string, GenreInsight>();

    for (const { stitchesCompleted, chart } of projects) {
      for (const { id, name } of chart.genres) {
        const genre = genreMap.get(id) ?? {
          genreId: id,
          name,
          projectCount: 0,
          totalStitches: 0,
        };
        genre.projectCount += 1;
        genre.totalStitches += stitchesCompleted;
        genreMap.set(id, genre);
      }
    }

    return [...genreMap.values()]
      .sort(
        (a, b) =>
          b.totalStitches - a.totalStitches ||
          b.projectCount - a.projectCount ||
          a.name.localeCompare(b.name),
      )
      .slice(0, limit);
  } catch (error) {
    console.error("[stats] computeGenreInsights failed:", {
      userId,
      statusGroups,
      limit,
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
}

/**
 * The genres Beth has stitched most: the stitches done on each genre's projects, whatever the size of
 * the design, so a chart she has not started adds nothing. A finished project adds only what was
 * logged, as in the app's other totals, and a project with several genres counts under each.
 */
export function getGenreInsights(userId: string, statusGroups: StatusGroup[], limit = 10) {
  const cacheKey = statusGroups.length > 0 ? [...statusGroups].sort().join(",") : "all";

  return unstable_cache(
    () => computeGenreInsights(userId, statusGroups, limit),
    // Not the old `stats-genre-insights` key: an answer cached under it has no project count, and a
    // cached answer can outlive the deployment that wrote it.
    [`stats-genres-stitched-${userId}-${cacheKey}-${limit}`],
    { tags: ["stats"], revalidate: STATS_CACHE_VOLATILE },
  )();
}
