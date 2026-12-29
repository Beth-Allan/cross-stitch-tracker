import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/db";
import { toCalendarDate, addCalendarDays, formatCalendarDate } from "@/lib/utils/calendar-date";
import { getUserTimezone, getTodayCalendarDate, getCurrentPeriod } from "./timezone";
import { dailyAverage } from "./daily-average";
import { buildDateFilter, type Scope, STATS_CACHE_VOLATILE, STATS_CACHE_STABLE } from "./utils";
import { calculateProgressPercent } from "@/lib/utils/progress";
import { chartTotalStitches, PART_SIZE_SELECT, type ProjectParts } from "@/lib/utils/size-category";
import type { CompletionEstimate } from "@/types/stats";

const MIN_SESSIONS = 3;

// A project stitched slowly enough can project a finish date past the representable calendar.
// Anything beyond this horizon already reads as "never", and clamping the *label* keeps one
// glacial project from throwing the whole estimates panel away.
const MAX_PROJECTION_DAYS = 365_000;

interface EstimableProject extends ProjectParts {
  id: string;
  stitchesCompleted: number;
  chart: {
    id: string;
    name: string;
    stitchCount: number;
    stitchesWide: number;
    stitchesHigh: number;
  };
  /** Oldest first. */
  sessions: { date: Date; stitchCount: number }[];
}

/** Null when the project has too little to go on: sessions, a total, or stitches left to do. */
function estimateCompletion(
  project: EstimableProject,
  today: string,
): { estimate: CompletionEstimate; daysRemaining: number } | null {
  if (project.sessions.length < MIN_SESSIONS) return null;

  const totalStitches = chartTotalStitches(project.chart, project);
  if (totalStitches <= 0) return null;

  const totalSessionStitches = project.sessions.reduce((sum, s) => sum + s.stitchCount, 0);
  const firstDay = toCalendarDate(project.sessions[0].date);
  const avgPerDay = dailyAverage(totalSessionStitches, firstDay, today);
  if (avgPerDay === null || avgPerDay <= 0) return null;

  const remaining = totalStitches - project.stitchesCompleted;
  if (remaining <= 0) return null;

  const daysRemaining = Math.ceil(remaining / avgPerDay);
  const estimatedDate = addCalendarDays(today, Math.min(daysRemaining, MAX_PROJECTION_DAYS));

  return {
    daysRemaining,
    estimate: {
      projectId: project.id,
      chartId: project.chart.id,
      projectName: project.chart.name,
      stitchesCompleted: project.stitchesCompleted,
      totalStitches,
      percentComplete: calculateProgressPercent(project.stitchesCompleted, totalStitches),
      estimatedDate: formatCalendarDate(estimatedDate, { month: "short", year: "numeric" }),
      avgPerDay: Math.round(avgPerDay * 10) / 10,
    },
  };
}

async function computeCompletionEstimates(
  userId: string,
  scope: Scope,
): Promise<CompletionEstimate[]> {
  try {
    const tz = getUserTimezone(userId);
    const dateFilter = buildDateFilter(scope);

    const projects = await prisma.project.findMany({
      where: {
        userId,
        status: { in: ["IN_PROGRESS", "ON_HOLD"] },
        ...(dateFilter ? { sessions: { some: { date: dateFilter } } } : {}),
      },
      include: {
        chart: {
          select: {
            id: true,
            name: true,
            stitchCount: true,
            stitchesWide: true,
            stitchesHigh: true,
          },
        },
        parts: { select: PART_SIZE_SELECT },
        sessions: {
          select: { date: true, stitchCount: true },
          orderBy: { date: "asc" },
        },
      },
    });

    const today = getTodayCalendarDate(tz);

    return projects
      .map((project) => estimateCompletion(project, today))
      .filter((result) => result !== null)
      .sort((a, b) => a.daysRemaining - b.daysRemaining)
      .map(({ estimate }) => estimate);
  } catch (error) {
    console.error("[stats] computeCompletionEstimates failed:", { userId, scope, error });
    throw error;
  }
}

export function getCompletionEstimates(userId: string, scope: Scope) {
  const { year: currentYear } = getCurrentPeriod(getUserTimezone(userId));
  const year = parseInt(scope, 10);
  const revalidate = !isNaN(year) && year < currentYear ? STATS_CACHE_STABLE : STATS_CACHE_VOLATILE;

  return unstable_cache(
    () => computeCompletionEstimates(userId, scope),
    [`stats-completion-estimates-${userId}-${scope}`],
    { tags: ["stats"], revalidate },
  )();
}

export async function getProjectCompletionEstimate(
  userId: string,
  projectId: string,
): Promise<CompletionEstimate | null> {
  try {
    const tz = getUserTimezone(userId);

    const project = await prisma.project.findUnique({
      where: { id: projectId, userId },
      include: {
        chart: {
          select: {
            id: true,
            name: true,
            stitchCount: true,
            stitchesWide: true,
            stitchesHigh: true,
          },
        },
        parts: { select: PART_SIZE_SELECT },
        sessions: {
          select: { date: true, stitchCount: true },
          orderBy: { date: "asc" },
        },
      },
    });

    if (!project) return null;

    return estimateCompletion(project, getTodayCalendarDate(tz))?.estimate ?? null;
  } catch (error) {
    console.error("[stats] getProjectCompletionEstimate failed:", { userId, projectId, error });
    throw error;
  }
}
