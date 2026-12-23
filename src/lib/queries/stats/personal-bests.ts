import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/db";
import {
  addCalendarDays,
  daysBetweenCalendarDates,
  parseCalendarDate,
  toCalendarDate,
} from "@/lib/utils/calendar-date";
import { getBestStitchingDay, getStreakLengths, type StreakLengths } from "./stitching-days";
import { getUserTimezone, getTodayCalendarDate, getCurrentPeriod } from "./timezone";
import { buildDateFilter, type Scope, STATS_CACHE_VOLATILE, STATS_CACHE_STABLE } from "./utils";
import type { PersonalBestRecord, ProjectLinkedRecord, AggregateRecord } from "@/types/stats";

const PROJECT_LINK = {
  projectId: true,
  project: { select: { chart: { select: { id: true, name: true } } } },
} as const;

interface LinkedSession {
  projectId: string;
  project: { chart: { id: string; name: string } };
}

function projectLink({ projectId, project: { chart } }: LinkedSession) {
  return { projectId, chartId: chart.id, projectName: chart.name };
}

async function findBestDay(
  userId: string,
  range: { gte: Date; lt: Date } | null,
): Promise<ProjectLinkedRecord> {
  const empty = { type: "bestDay", label: "Best Day", value: 0, unit: "stitches" } as const;

  const best = await getBestStitchingDay(userId, { range });
  if (!best || best.total <= 0) return empty;

  // The record links to one project: the one with that day's biggest session
  const topSession = await prisma.stitchSession.findFirst({
    where: {
      project: { userId },
      date: {
        gte: parseCalendarDate(best.day),
        lt: parseCalendarDate(addCalendarDays(best.day, 1)),
      },
    },
    orderBy: [{ stitchCount: "desc" }, { createdAt: "desc" }],
    select: PROJECT_LINK,
  });

  return {
    ...empty,
    value: best.total,
    date: best.day,
    ...(topSession ? projectLink(topSession) : {}),
  };
}

async function findBestSession(
  userId: string,
  range: { gte: Date; lt: Date } | null,
): Promise<ProjectLinkedRecord> {
  const empty = { type: "bestSession", label: "Best Session", value: 0, unit: "stitches" } as const;

  const best = await prisma.stitchSession.findFirst({
    where: { project: { userId }, ...(range ? { date: range } : {}) },
    orderBy: [{ stitchCount: "desc" }, { date: "desc" }, { createdAt: "desc" }],
    select: { date: true, stitchCount: true, ...PROJECT_LINK },
  });
  if (!best || best.stitchCount <= 0) return empty;

  return {
    ...empty,
    value: best.stitchCount,
    date: toCalendarDate(best.date),
    ...projectLink(best),
  };
}

/** The most recent run, while it can still be going: its last day is today or yesterday. */
function currentStreakLength(userId: string, streaks: StreakLengths | null): number {
  if (!streaks) return 0;
  const today = getTodayCalendarDate(getUserTimezone(userId));
  return daysBetweenCalendarDates(today, streaks.lastDay) <= 1 ? streaks.latest : 0;
}

async function computePersonalBests(userId: string, scope: Scope): Promise<PersonalBestRecord[]> {
  try {
    const range = buildDateFilter(scope);

    const [bestDay, bestSession, streaks] = await Promise.all([
      findBestDay(userId, range),
      findBestSession(userId, range),
      getStreakLengths(userId, { range }),
    ]);

    const longestStreak: AggregateRecord = {
      type: "longestStreak",
      label: "Longest Streak",
      value: streaks?.longest ?? 0,
      unit: "days",
    };

    const currentStreak: AggregateRecord = {
      type: "currentStreak",
      label: "Current Streak",
      value: scope === "all" ? currentStreakLength(userId, streaks) : 0,
      unit: "days",
    };

    return [bestDay, bestSession, longestStreak, currentStreak];
  } catch (error) {
    console.error("[stats] computePersonalBests failed:", { userId, scope, error });
    throw error;
  }
}

export function getPersonalBests(userId: string, scope: Scope) {
  const { year: currentYear } = getCurrentPeriod(getUserTimezone(userId));
  const year = parseInt(scope, 10);
  const revalidate = !isNaN(year) && year < currentYear ? STATS_CACHE_STABLE : STATS_CACHE_VOLATILE;

  return unstable_cache(
    () => computePersonalBests(userId, scope),
    [`stats-personal-bests-${userId}-${scope}`],
    { tags: ["stats"], revalidate },
  )();
}
