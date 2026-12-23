import { prisma } from "@/lib/db";
import { parseCalendarDate, toCalendarDate, addCalendarDays } from "@/lib/utils/calendar-date";
import { getBestStitchingDay, getStreakLengths } from "./stitching-days";
import type { BrokenRecord } from "@/types/stats";

/**
 * Expects the session to already be committed to the DB (reads fresh data, not cached).
 * Non-critical — callers should wrap in try/catch so detection failures
 * never block session creation.
 */
export async function detectBrokenRecords(
  userId: string,
  session: { date: Date; stitchCount: number; projectId: string },
): Promise<BrokenRecord[]> {
  try {
    const records: BrokenRecord[] = [];

    const todayStr = toCalendarDate(session.date);
    const dayStart = parseCalendarDate(todayStr);
    const dayEnd = parseCalendarDate(addCalendarDays(todayStr, 1));

    const [todayAggregate, otherBestDay, topSessions, streaks, streaksWithoutToday] =
      await Promise.all([
        prisma.stitchSession.aggregate({
          where: {
            project: { userId },
            date: { gte: dayStart, lt: dayEnd },
          },
          _sum: { stitchCount: true },
        }),
        getBestStitchingDay(userId, { exceptDay: todayStr }),
        // Two are enough: once this session is set aside, the other is the best of the rest
        prisma.stitchSession.findMany({
          where: { project: { userId } },
          select: { date: true, stitchCount: true },
          orderBy: { stitchCount: "desc" },
          take: 2,
        }),
        getStreakLengths(userId),
        getStreakLengths(userId, { exceptDay: todayStr }),
      ]);

    const todayTotal = todayAggregate._sum.stitchCount ?? 0;
    const previousBestDay = otherBestDay?.total ?? 0;

    if (todayTotal > previousBestDay) {
      records.push({
        type: "bestDay",
        label: "Best Day",
        oldValue: previousBestDay,
        newValue: todayTotal,
        unit: "stitches",
      });
    }

    // Skip one matching instance by stitchCount+date to avoid self-comparison
    let previousBestSession = 0;
    let skippedSelf = false;
    for (const s of topSessions) {
      if (!skippedSelf && s.stitchCount === session.stitchCount) {
        if (toCalendarDate(s.date) === todayStr) {
          skippedSelf = true;
          continue;
        }
      }
      if (s.stitchCount > previousBestSession) previousBestSession = s.stitchCount;
    }

    if (session.stitchCount > previousBestSession) {
      records.push({
        type: "bestSession",
        label: "Best Session",
        oldValue: previousBestSession,
        newValue: session.stitchCount,
        unit: "stitches",
      });
    }

    const longestStreakAll = streaks?.longest ?? 0;
    const longestStreakWithout = streaksWithoutToday?.longest ?? 0;

    if (longestStreakAll > longestStreakWithout) {
      records.push({
        type: "longestStreak",
        label: "Longest Streak",
        oldValue: longestStreakWithout,
        newValue: longestStreakAll,
        unit: "days",
      });
    }

    return records;
  } catch (error) {
    console.error("[stats] detectBrokenRecords failed:", { userId, session, error });
    throw error;
  }
}
