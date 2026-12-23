import { unstable_cache } from "next/cache";
import { getWeekdayTotals } from "./stitching-days";
import { STATS_CACHE_VOLATILE } from "./utils";
import type { DayOfWeekData } from "@/types/stats";

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

async function computeDayOfWeekPattern(userId: string): Promise<DayOfWeekData[]> {
  try {
    const totals = new Map((await getWeekdayTotals(userId)).map((row) => [row.weekday, row]));

    return DAY_LABELS.map((dayOfWeek, index) => {
      const day = totals.get(index + 1);
      return { dayOfWeek, avgStitches: day ? Math.round(day.stitches / day.sessions) : 0 };
    });
  } catch (error) {
    console.error("[stats] computeDayOfWeekPattern failed:", { userId, error });
    throw error;
  }
}

export function getDayOfWeekPattern(userId: string) {
  return unstable_cache(() => computeDayOfWeekPattern(userId), [`stats-dayofweek-${userId}`], {
    tags: ["stats"],
    revalidate: STATS_CACHE_VOLATILE,
  })();
}
