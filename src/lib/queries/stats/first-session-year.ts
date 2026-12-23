import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/db";
import { STATS_CACHE_VOLATILE } from "./utils";

async function computeFirstSessionYear(userId: string): Promise<number | null> {
  try {
    const { _min } = await prisma.stitchSession.aggregate({
      where: { project: { userId } },
      _min: { date: true },
    });

    return _min.date?.getUTCFullYear() ?? null;
  } catch (error) {
    console.error("[stats] computeFirstSessionYear failed:", { userId, error });
    throw error;
  }
}

/** The year of the user's earliest session, or null when none is logged. */
export function getFirstSessionYear(userId: string) {
  return unstable_cache(
    () => computeFirstSessionYear(userId),
    [`stats-first-session-year-${userId}`],
    { tags: ["stats"], revalidate: STATS_CACHE_VOLATILE },
  )();
}
