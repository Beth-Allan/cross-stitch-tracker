"use server";

import { requireAuth } from "@/lib/auth-guard";
import { listCoverKey } from "@/lib/utils/cover-keys";
import { prisma } from "@/lib/db";
import { summariseSessionDays, type SessionDayTotals } from "@/lib/utils/session-days";
import { isInCalendarDateRange, toCalendarDate } from "@/lib/utils/calendar-date";
import { dailyAverage } from "@/lib/queries/stats/daily-average";
import { getUserTimezone, getCurrentPeriod } from "@/lib/queries/stats/timezone";
import { calculateProgressPercent } from "@/lib/utils/progress";
import { partsOut, PARTS_OUT_SELECT } from "@/lib/utils/parts-out";
import { FINISHED_PARTS_COUNT, partsFinishedLine } from "@/lib/utils/parts-tally";
import { chartTotalStitches } from "@/lib/utils/size-category";
import { mapFocalPoint } from "@/types/focal-point";
import type {
  ProjectDashboardData,
  HeroStatsData,
  ProgressBucket,
  ProgressBucketId,
  BucketProject,
  FinishedProjectData,
} from "@/types/dashboard";

const BUCKET_DEFINITIONS: ReadonlyArray<{
  id: ProgressBucketId;
  label: string;
  range: string;
}> = [
  { id: "unstarted", label: "Unstarted", range: "0%" },
  { id: "0-25", label: "Just Getting Started", range: "1-25%" },
  { id: "25-50", label: "Making Progress", range: "25-50%" },
  { id: "50-75", label: "Over Halfway", range: "50-75%" },
  { id: "75-100", label: "Almost There", range: "75-100%" },
];

const UNSTARTED_STATUSES = new Set(["UNSTARTED", "KITTING", "KITTED"]);
const FINISHED_STATUSES = new Set(["FINISHED", "FFO"]);
const WIP_STATUS = "IN_PROGRESS";

function assignBucketId(status: string, progressPercent: number): ProgressBucketId | null {
  if (FINISHED_STATUSES.has(status)) return null; // excluded from buckets
  if (UNSTARTED_STATUSES.has(status)) return "unstarted";

  // IN_PROGRESS or ON_HOLD — assign by percent range
  if (progressPercent <= 0) return "unstarted";
  if (progressPercent <= 25) return "0-25";
  if (progressPercent <= 50) return "25-50";
  if (progressPercent <= 75) return "50-75";
  return "75-100";
}

/**
 * Logged stitches over every day from the first session to the finish (SES-007, SES-008). A project
 * with no usable finish date, or with a session after it, runs to its last session instead. Stitches
 * done before the project was added are left out: nothing says which days they took.
 */
function finishedDailyAverage(days: SessionDayTotals | undefined, finishDate: Date | null): number {
  if (!days) return 0;
  // The form accepts a five-digit year, and one mistyped date must not take the dashboard down
  const usableFinish = finishDate && isInCalendarDateRange(finishDate) ? finishDate : null;
  const end = usableFinish && usableFinish > days.lastDate ? usableFinish : days.lastDate;
  return Math.round(
    dailyAverage(days.stitches, toCalendarDate(days.firstDate), toCalendarDate(end)) ?? 0,
  );
}

/**
 * Fetches all data for the Project Dashboard tab: hero stats, progress buckets,
 * and finished project stats.
 *
 * Two concurrent queries, no N+1: the project rows with their supply counts, and the session
 * days rolled up per project. Supply counts come back as `_count` and stitching days from a
 * `groupBy`, so neither grows a row per junction row or per session.
 *
 * requireAuth() is called at function entry, and **both** queries carry their own userId
 * filter — data isolation rests on the pair, not on one query.
 */
export async function getProjectDashboardData(): Promise<ProjectDashboardData> {
  const user = await requireAuth();

  const [projects, sessionDayRows] = await Promise.all([
    prisma.project.findMany({
      where: { userId: user.id },
      include: {
        chart: {
          select: {
            id: true,
            name: true,
            stitchCount: true,
            stitchesWide: true,
            stitchesHigh: true,
            coverImageUrl: true,
            coverThumbnailUrl: true,
            focalPointX: true,
            focalPointY: true,
            designer: { select: { name: true } },
            genres: { select: { name: true } },
          },
        },
        parts: { select: PARTS_OUT_SELECT },
        _count: {
          select: {
            projectThreads: { where: { notInUse: false } },
            projectBeads: { where: { notInUse: false } },
            projectSpecialty: { where: { notInUse: false } },
            ...FINISHED_PARTS_COUNT,
          },
        },
        fabric: {
          select: {
            name: true,
            brand: { select: { name: true } },
          },
        },
      },
    }),
    prisma.stitchSession.groupBy({
      by: ["projectId", "date"],
      where: { project: { userId: user.id } },
      _sum: { stitchCount: true },
    }),
  ]);

  const sessionDays = summariseSessionDays(sessionDayRows);

  const wips = projects.filter((p) => p.status === WIP_STATUS);
  const { year: currentYear } = getCurrentPeriod(getUserTimezone(user.id));

  const wipProgressValues = wips.map((p) =>
    calculateProgressPercent(p.stitchesCompleted, chartTotalStitches(p.chart, p)),
  );

  const averageProgress =
    wipProgressValues.length > 0
      ? Math.round(wipProgressValues.reduce((a, b) => a + b, 0) / wipProgressValues.length)
      : 0;

  let closestToCompletion: HeroStatsData["closestToCompletion"] = null;
  if (wips.length > 0) {
    let maxPercent = -1;
    let maxProject: (typeof wips)[number] | null = null;
    for (const p of wips) {
      const pct = calculateProgressPercent(p.stitchesCompleted, chartTotalStitches(p.chart, p));
      if (pct > maxPercent) {
        maxPercent = pct;
        maxProject = p;
      }
    }
    if (maxProject) {
      closestToCompletion = {
        projectId: maxProject.id,
        name: maxProject.chart.name,
        percent: maxPercent,
      };
    }
  }

  const finishedProjects = projects.filter((p) => FINISHED_STATUSES.has(p.status));

  const heroStats: HeroStatsData = {
    totalWIPs: wips.length,
    averageProgress,
    closestToCompletion,
    finishedThisYear: finishedProjects.filter(
      (p) => p.finishDate && p.finishDate.getUTCFullYear() === currentYear,
    ).length,
    finishedAllTime: finishedProjects.length,
    totalStitchesAllProjects: projects.reduce((sum, p) => sum + p.stitchesCompleted, 0),
  };

  const bucketProjectsMap = new Map<ProgressBucketId, BucketProject[]>();
  for (const def of BUCKET_DEFINITIONS) {
    bucketProjectsMap.set(def.id, []);
  }

  for (const p of projects) {
    const progressPercent = calculateProgressPercent(
      p.stitchesCompleted,
      chartTotalStitches(p.chart, p),
    );
    const bucketId = assignBucketId(p.status, progressPercent);
    if (bucketId === null) continue; // finished — excluded from buckets

    const days = sessionDays.get(p.id);

    bucketProjectsMap.get(bucketId)!.push({
      projectId: p.id,
      chartId: p.chart.id,
      projectName: p.chart.name,
      designerName: p.chart.designer?.name ?? null,
      coverThumbnailUrl: listCoverKey(p.chart),
      ...mapFocalPoint(p.chart.focalPointX, p.chart.focalPointY),
      status: p.status,
      progressPercent,
      totalStitches: chartTotalStitches(p.chart, p),
      stitchesCompleted: p.stitchesCompleted,
      lastSessionDate: days?.lastDate ?? null,
      partsLine: partsFinishedLine(p),
      partsOut: partsOut(p.chart, p),
      stitchingDays: days?.days ?? 0,
    });
  }

  const progressBuckets: ProgressBucket[] = BUCKET_DEFINITIONS.map((def) => {
    const bucketProjects = bucketProjectsMap.get(def.id)!;
    return {
      id: def.id,
      label: def.label,
      range: def.range,
      count: bucketProjects.length,
      projects: bucketProjects,
    };
  });

  const finishedProjectData: FinishedProjectData[] = finishedProjects
    .map((p) => {
      const days = sessionDays.get(p.id);

      const startToFinishDays =
        p.startDate && p.finishDate
          ? Math.ceil((p.finishDate.getTime() - p.startDate.getTime()) / (1000 * 60 * 60 * 24))
          : null;

      return {
        projectId: p.id,
        chartId: p.chart.id,
        projectName: p.chart.name,
        designerName: p.chart.designer?.name ?? null,
        coverThumbnailUrl: listCoverKey(p.chart),
        fabricDescription: p.fabric ? `${p.fabric.brand.name} ${p.fabric.name}` : null,
        startDate: p.startDate,
        finishDate: p.finishDate,
        startToFinishDays,
        stitchingDays: days?.days ?? 0,
        totalStitches: chartTotalStitches(p.chart, p),
        threadCount: p._count.projectThreads,
        beadCount: p._count.projectBeads,
        specialtyCount: p._count.projectSpecialty,
        avgDailyStitches: finishedDailyAverage(days, p.finishDate),
        genres: p.chart.genres.map((g) => g.name),
      };
    })
    .sort((a, b) => {
      // Default sort by finishDate DESC (most recent first)
      if (!a.finishDate && !b.finishDate) return 0;
      if (!a.finishDate) return 1;
      if (!b.finishDate) return -1;
      return b.finishDate.getTime() - a.finishDate.getTime();
    });

  return {
    heroStats,
    progressBuckets,
    finishedProjects: finishedProjectData,
  };
}
