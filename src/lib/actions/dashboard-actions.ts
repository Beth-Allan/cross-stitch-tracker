"use server";

import { requireAuth } from "@/lib/auth-guard";
import { listCoverKey } from "@/lib/utils/cover-keys";
import { prisma } from "@/lib/db";
import { NOT_STARTED_STATUSES } from "@/lib/utils/status";
import type { Prisma } from "@/generated/prisma/client";
import { summariseSessionDays } from "@/lib/utils/session-days";
import { mapFocalPoint } from "@/types/focal-point";
import { partsOut, PARTS_OUT_SELECT } from "@/lib/utils/parts-out";
import { FINISHED_PARTS_COUNT, partsFinishedLine } from "@/lib/utils/parts-tally";
import { calculateProgressPercent } from "@/lib/utils/progress";
import {
  chartTotalStitches,
  PART_SIZE_SELECT,
  PROJECT_PARTS_SELECT,
  UNCOUNTED,
} from "@/lib/utils/size-category";
import { getTodayCalendarDate, getUserTimezone } from "@/lib/queries/stats/timezone";
import type {
  CurrentlyStitchingProject,
  StartNextProject,
  BuriedTreasure,
  CollectionStats,
  SpotlightProject,
  MainDashboardData,
} from "@/types/dashboard";

/**
 * Currently Stitching: IN_PROGRESS and ON_HOLD projects sorted by most recent session.
 */
async function getCurrentlyStitchingProjects(userId: string): Promise<CurrentlyStitchingProject[]> {
  const where = {
    userId,
    status: { in: ["IN_PROGRESS", "ON_HOLD"] },
  } satisfies Prisma.ProjectWhereInput;

  // One group per (project, date) instead of one row per session; summariseSessionDays folds
  // those groups into the three figures below.
  const [projects, dayTotals] = await Promise.all([
    prisma.project.findMany({
      where,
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
          },
        },
        parts: { select: PARTS_OUT_SELECT },
        _count: { select: FINISHED_PARTS_COUNT },
      },
    }),
    prisma.stitchSession.groupBy({
      by: ["projectId", "date"],
      where: { project: where },
      _sum: { timeSpentMinutes: true },
    }),
  ]);

  const daysByProject = summariseSessionDays(dayTotals);

  return projects
    .map((p) => {
      const totals = daysByProject.get(p.id);
      const lastSessionDate = totals?.lastDate ?? null;
      const totalTimeMinutes = totals?.minutes ?? 0;
      const stitchingDays = totals?.days ?? 0;
      const totalStitches = chartTotalStitches(p.chart, p);

      return {
        projectId: p.id,
        chartId: p.chart.id,
        projectName: p.chart.name,
        designerName: p.chart.designer?.name ?? null,
        coverThumbnailUrl: listCoverKey(p.chart),
        ...mapFocalPoint(p.chart.focalPointX, p.chart.focalPointY),
        status: p.status,
        stitchesCompleted: p.stitchesCompleted,
        totalStitches,
        progressPercent: calculateProgressPercent(p.stitchesCompleted, totalStitches),
        lastSessionDate,
        totalTimeMinutes,
        stitchingDays,
        partsLine: partsFinishedLine(p),
        partsOut: partsOut(p.chart, p),
      };
    })
    .sort((a, b) => {
      if (!a.lastSessionDate && !b.lastSessionDate) return 0;
      if (!a.lastSessionDate) return 1;
      if (!b.lastSessionDate) return -1;
      return b.lastSessionDate.getTime() - a.lastSessionDate.getTime();
    });
}

/** Start Next: every project flagged wantToStartNext that has not been started, oldest first. */
async function getStartNextProjects(userId: string): Promise<StartNextProject[]> {
  const charts = await prisma.chart.findMany({
    where: {
      project: {
        userId,
        wantToStartNext: true,
        status: { in: NOT_STARTED_STATUSES },
      },
    },
    orderBy: { dateAdded: "asc" },
    include: {
      designer: { select: { name: true } },
      genres: { select: { name: true } },
      project: { select: { id: true, status: true, ...PROJECT_PARTS_SELECT } },
    },
  });

  return charts
    .filter((c) => c.project)
    .map((c) => ({
      projectId: c.project!.id,
      chartId: c.id,
      projectName: c.name,
      designerName: c.designer?.name ?? null,
      coverThumbnailUrl: c.coverThumbnailUrl,
      coverImageUrl: c.coverImageUrl,
      ...mapFocalPoint(c.focalPointX, c.focalPointY),
      status: c.project!.status,
      totalStitches: chartTotalStitches(c, c.project),
      genres: c.genres.map((g) => g.name),
    }));
}

/**
 * Buried Treasures: Oldest 10% of unstarted charts, max 5, sorted oldest-first.
 * Uses dynamic threshold. At least 1 is always returned.
 */
async function getBuriedTreasures(userId: string): Promise<BuriedTreasure[]> {
  // Charts that are unstarted (project with UNSTARTED status OR no project at all)
  const where = {
    OR: [
      { project: { userId, status: "UNSTARTED" } },
      // A chart with no project has no owner to check — Chart carries no userId, so this arm
      // is only sound while the app has one user
      { project: null },
    ],
  } satisfies Prisma.ChartWhereInput;

  // The threshold needs the size of the pool, not the pool itself: count first, then fetch only
  // the rows that will be rendered.
  const total = await prisma.chart.count({ where });
  if (total === 0) return [];

  // Dynamic threshold: oldest 10%, minimum 1, maximum 5
  const threshold = Math.max(Math.ceil(total * 0.1), 1);
  const count = Math.min(threshold, 5);

  const charts = await prisma.chart.findMany({
    where,
    include: {
      designer: { select: { name: true } },
      genres: { select: { name: true } },
      project: { select: { id: true } },
    },
    orderBy: { dateAdded: "asc" },
    take: count,
  });

  return charts.map((c) => ({
    chartId: c.id,
    projectId: c.project?.id ?? null,
    chartName: c.name,
    designerName: c.designer?.name ?? null,
    coverThumbnailUrl: listCoverKey(c),
    ...mapFocalPoint(c.focalPointX, c.focalPointY),
    dateAdded: c.dateAdded,
    daysInLibrary: Math.floor((Date.now() - c.dateAdded.getTime()) / (1000 * 60 * 60 * 24)),
    genres: c.genres.map((g) => g.name),
  }));
}

/**
 * Collection Stats: Aggregated counts across all user projects.
 */
async function getCollectionStats(userId: string): Promise<CollectionStats> {
  const sizedProject = {
    id: true,
    chart: { select: { name: true, ...PART_SIZE_SELECT } },
    ...PROJECT_PARTS_SELECT,
  };

  // Eight scalars: the status breakdown carries six of them, and the most recent finish is the
  // first row of an ordered query. The largest project is that too, against the charts with no
  // stitch count, whose total the database cannot order by.
  const [statusTotals, recentFinish, largestCounted, uncounted] = await Promise.all([
    prisma.project.groupBy({
      by: ["status"],
      where: { userId },
      _count: { _all: true },
      _sum: { stitchesCompleted: true },
    }),
    prisma.project.findFirst({
      where: { userId, status: { in: ["FINISHED", "FFO"] }, finishDate: { not: null } },
      // id breaks ties, so two finishes on the same day always pick the same one
      orderBy: [{ finishDate: "desc" }, { id: "asc" }],
      select: { id: true, finishDate: true, chart: { select: { name: true } } },
    }),
    prisma.project.findFirst({
      where: { userId },
      orderBy: [{ chart: { stitchCount: "desc" } }, { id: "asc" }],
      select: sizedProject,
    }),
    prisma.project.findMany({
      where: { userId, chart: UNCOUNTED },
      orderBy: { id: "asc" },
      select: sizedProject,
    }),
  ]);

  const countOf = (statuses: readonly string[]) =>
    statusTotals
      .filter((row) => statuses.includes(row.status))
      .reduce((sum, row) => sum + row._count._all, 0);

  const totalProjects = statusTotals.reduce((sum, row) => sum + row._count._all, 0);
  const totalWIP = countOf(["IN_PROGRESS"]);
  const totalOnHold = countOf(["ON_HOLD"]);
  const totalUnstarted = countOf(["UNSTARTED", "KITTING", "KITTED"]);
  const totalFinished = countOf(["FINISHED", "FFO"]);
  const totalStitchesCompleted = statusTotals.reduce(
    (sum, row) => sum + (row._sum.stitchesCompleted ?? 0),
    0,
  );

  const mostRecentFinish: CollectionStats["mostRecentFinish"] = recentFinish
    ? {
        projectId: recentFinish.id,
        name: recentFinish.chart.name,
        finishDate: recentFinish.finishDate!,
      }
    : null;

  let largestProject: CollectionStats["largestProject"] = null;
  for (const project of largestCounted ? [largestCounted, ...uncounted] : uncounted) {
    const stitchCount = chartTotalStitches(project.chart, project);
    if (stitchCount > (largestProject?.stitchCount ?? 0)) {
      largestProject = { projectId: project.id, name: project.chart.name, stitchCount };
    }
  }

  return {
    totalProjects,
    totalWIP,
    totalOnHold,
    totalUnstarted,
    totalFinished,
    totalStitchesCompleted,
    mostRecentFinish,
    largestProject,
  };
}

/**
 * Random Spotlight: Returns a random project with chart, designer, and genre data.
 * Uses server-side random to avoid hydration mismatch.
 */
async function getRandomSpotlightProject(userId: string): Promise<SpotlightProject | null> {
  const count = await prisma.project.count({ where: { userId } });
  if (count === 0) return null;

  const skip = Math.floor(Math.random() * count);
  const project = await prisma.project.findFirst({
    where: { userId },
    skip,
    include: {
      chart: {
        select: {
          id: true,
          name: true,
          stitchCount: true,
          stitchesWide: true,
          stitchesHigh: true,
          coverThumbnailUrl: true,
          coverImageUrl: true,
          focalPointX: true,
          focalPointY: true,
          designer: { select: { name: true } },
          genres: { select: { name: true } },
        },
      },
      parts: { select: PARTS_OUT_SELECT },
      _count: { select: FINISHED_PARTS_COUNT },
    },
  });

  if (!project) return null;

  const totalStitches = chartTotalStitches(project.chart, project);

  return {
    projectId: project.id,
    chartId: project.chart.id,
    projectName: project.chart.name,
    designerName: project.chart.designer?.name ?? null,
    coverThumbnailUrl: project.chart.coverThumbnailUrl,
    coverImageUrl: project.chart.coverImageUrl,
    ...mapFocalPoint(project.chart.focalPointX, project.chart.focalPointY),
    status: project.status,
    genres: project.chart.genres.map((g) => g.name),
    totalStitches,
    progressPercent: calculateProgressPercent(project.stitchesCompleted, totalStitches),
    partsLine: partsFinishedLine(project),
    partsOut: partsOut(project.chart, project),
  };
}

/**
 * Main Dashboard: Fetches all data sections in parallel.
 * Uses Promise.all() for optimal Neon cold start handling.
 */
export async function getMainDashboardData(): Promise<MainDashboardData> {
  const user = await requireAuth();

  const [
    currentlyStitching,
    startNextProjects,
    buriedTreasures,
    collectionStats,
    spotlightProject,
  ] = await Promise.all([
    getCurrentlyStitchingProjects(user.id),
    getStartNextProjects(user.id),
    getBuriedTreasures(user.id),
    getCollectionStats(user.id),
    getRandomSpotlightProject(user.id),
  ]);

  return {
    currentlyStitching,
    startNextProjects,
    buriedTreasures,
    collectionStats,
    spotlightProject,
    today: getTodayCalendarDate(getUserTimezone(user.id)),
  };
}

/**
 * Spotlight Shuffle: Server action called by the Shuffle button.
 * Returns a new random project for the spotlight section.
 */
export async function getSpotlightProject(): Promise<SpotlightProject | null> {
  const user = await requireAuth();
  return getRandomSpotlightProject(user.id);
}
