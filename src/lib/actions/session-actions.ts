"use server";

import { cache } from "react";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { firstValidationMessage } from "@/lib/utils/action-errors";
import type { Prisma } from "@/generated/prisma/client";
import { processAndStoreImage, deleteFile } from "@/lib/actions/upload-actions";
import { detectBrokenRecords } from "@/lib/queries/stats/record-detection";
import { latestCalendarDateAnywhere, parseCalendarDate } from "@/lib/utils/calendar-date";
import { chartTotalStitches, type ChartSize } from "@/lib/utils/size-category";
import { sessionFormSchema, sessionListSchema } from "@/lib/validations/session";
import type {
  SessionFormInput,
  SessionListInput,
  SessionListParams,
} from "@/lib/validations/session";
import type {
  StitchSessionRow,
  ActiveProjectForPicker,
  ProjectSessionStats,
} from "@/types/session";
import type { BrokenRecord } from "@/types/stats";

const SESSIONS_PAGE_SIZE = 25;

// startingStitches fetched inside transaction to stay atomic with the sum
async function recalculateProgress(tx: Prisma.TransactionClient, projectId: string): Promise<void> {
  const [aggregation, project] = await Promise.all([
    tx.stitchSession.aggregate({
      where: { projectId },
      _sum: { stitchCount: true },
    }),
    tx.project.findUnique({
      where: { id: projectId },
      select: { startingStitches: true },
    }),
  ]);

  const sessionSum = aggregation._sum.stitchCount ?? 0;
  const startingStitches = project?.startingStitches ?? 0;

  await tx.project.update({
    where: { id: projectId },
    data: { stitchesCompleted: startingStitches + sessionSum },
  });
}

const ACTIVE_STATUSES = ["IN_PROGRESS", "ON_HOLD", "KITTING", "KITTED"] as const;

// A session belongs to the date where Beth is (SES-002), which the server cannot know, so it
// refuses only a date no place on Earth has reached. The logging box, which runs on her device,
// refuses anything past her own today.
function isFutureDate(date: string): boolean {
  return date > latestCalendarDateAnywhere();
}

function exceedsTotal(stitches: number, chart: ChartSize): boolean {
  const total = chartTotalStitches(chart);
  return total > 0 && stitches > total;
}

/**
 * Removes a session photo the row no longer points at. `deleteFile` reports failure
 * by returning rather than throwing, so both arms are read: discarding the returned
 * result is what made the `.catch()` here decorative, and a lost photo silent.
 */
async function discardSessionPhoto(key: string, what: string): Promise<void> {
  const result = await deleteFile(key).catch((error) => {
    console.warn(`[R2] ${what} cleanup failed:`, key, error);
    return null;
  });
  if (result && !result.success) {
    console.warn(`[R2] ${what} cleanup failed:`, key, result.error);
  }
}

export async function createSession(formData: SessionFormInput) {
  const user = await requireAuth();

  try {
    const validated = sessionFormSchema.parse(formData);

    if (isFutureDate(validated.date)) {
      return { success: false as const, error: "Date cannot be in the future" };
    }

    // Verify project ownership
    const project = await prisma.project.findUnique({
      where: { id: validated.projectId },
      select: {
        id: true,
        userId: true,
        chartId: true,
        startingStitches: true,
        stitchesCompleted: true,
        chart: { select: { stitchCount: true, stitchesWide: true, stitchesHigh: true } },
      },
    });
    if (!project || project.userId !== user.id) {
      return { success: false as const, error: "Project not found" };
    }

    const session = await prisma.$transaction(async (tx) => {
      const created = await tx.stitchSession.create({
        data: {
          projectId: validated.projectId,
          date: parseCalendarDate(validated.date),
          stitchCount: validated.stitchCount,
          timeSpentMinutes: validated.timeSpentMinutes,
          photoKey: validated.photoKey,
        },
      });

      await recalculateProgress(tx, validated.projectId);

      return created;
    });

    let returnSession = session;
    if (session.photoKey) {
      try {
        const result = await processAndStoreImage(session.id, session.photoKey, "sessions");
        if (result.success) {
          await prisma.stitchSession.update({
            where: { id: session.id },
            data: { photoKey: result.optimizedKey },
          });
          returnSession = { ...session, photoKey: result.optimizedKey };
          await discardSessionPhoto(session.photoKey, "raw file");
        } else {
          console.warn("Image optimization skipped for session photo — using raw image");
        }
      } catch (err) {
        console.warn("Session photo optimization failed:", err);
      }
    }

    let brokenRecords: BrokenRecord[] = [];
    try {
      brokenRecords = await detectBrokenRecords(user.id, {
        date: parseCalendarDate(validated.date),
        stitchCount: validated.stitchCount,
        projectId: validated.projectId,
      });
    } catch (err) {
      console.warn("[stats] Record detection failed (non-blocking):", err);
    }

    let warning: "overTotal" | undefined;
    if (exceedsTotal(project.stitchesCompleted + validated.stitchCount, project.chart)) {
      warning = "overTotal";
    }

    revalidatePath(`/charts/${project.chartId}`);
    revalidatePath("/sessions");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const, session: returnSession, brokenRecords, warning };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    console.error("createSession error:", error);
    return { success: false as const, error: "Failed to create session" };
  }
}

export async function updateSession(sessionId: string, formData: SessionFormInput) {
  const user = await requireAuth();

  try {
    const validated = sessionFormSchema.parse(formData);

    if (isFutureDate(validated.date)) {
      return { success: false as const, error: "Date cannot be in the future" };
    }

    const existing = await prisma.stitchSession.findUnique({
      where: { id: sessionId },
      include: {
        project: {
          select: {
            id: true,
            userId: true,
            chartId: true,
            startingStitches: true,
            stitchesCompleted: true,
            chart: { select: { stitchCount: true, stitchesWide: true, stitchesHigh: true } },
          },
        },
      },
    });
    if (!existing || !existing.project || existing.project.userId !== user.id) {
      return { success: false as const, error: "Session not found" };
    }

    const projectId = existing.project.id;
    const chartId = existing.project.chartId;

    if (validated.projectId !== projectId) {
      return {
        success: false as const,
        error: "Changing the project for an existing session is not supported",
      };
    }

    const session = await prisma.$transaction(async (tx) => {
      const updated = await tx.stitchSession.update({
        where: { id: sessionId },
        data: {
          date: parseCalendarDate(validated.date),
          stitchCount: validated.stitchCount,
          timeSpentMinutes: validated.timeSpentMinutes,
          photoKey: validated.photoKey,
        },
      });

      await recalculateProgress(tx, projectId);

      return updated;
    });

    // Optimize session photo only when it's a NEW photo (not already optimized)
    let returnSession = session;
    if (session.photoKey && session.photoKey !== existing.photoKey) {
      try {
        const result = await processAndStoreImage(session.id, session.photoKey, "sessions");
        if (result.success) {
          await prisma.stitchSession.update({
            where: { id: session.id },
            data: { photoKey: result.optimizedKey },
          });
          returnSession = { ...session, photoKey: result.optimizedKey };
          await discardSessionPhoto(session.photoKey, "raw file");
          if (existing.photoKey) {
            await discardSessionPhoto(existing.photoKey, "old photo");
          }
        } else {
          console.warn("Image optimization skipped for session photo — using raw image");
        }
      } catch (err) {
        console.warn("Session photo optimization failed:", err);
      }
    }

    let warning: "overTotal" | undefined;
    const stitchDelta = validated.stitchCount - existing.stitchCount;
    if (exceedsTotal(existing.project.stitchesCompleted + stitchDelta, existing.project.chart)) {
      warning = "overTotal";
    }

    revalidatePath(`/charts/${chartId}`);
    revalidatePath("/sessions");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const, session: returnSession, warning };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    console.error("updateSession error:", error);
    return { success: false as const, error: "Failed to update session" };
  }
}

export async function deleteSession(sessionId: string) {
  const user = await requireAuth();

  try {
    const existing = await prisma.stitchSession.findUnique({
      where: { id: sessionId },
      include: {
        project: {
          select: { id: true, userId: true, chartId: true, startingStitches: true },
        },
      },
    });
    if (!existing || !existing.project || existing.project.userId !== user.id) {
      return { success: false as const, error: "Session not found" };
    }

    const projectId = existing.project.id;
    const chartId = existing.project.chartId;

    await prisma.$transaction(async (tx) => {
      await tx.stitchSession.delete({
        where: { id: sessionId },
      });

      await recalculateProgress(tx, projectId);
    });

    if (existing.photoKey) {
      await discardSessionPhoto(existing.photoKey, "raw file");
    }

    revalidatePath(`/charts/${chartId}`);
    revalidatePath("/sessions");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const };
  } catch (error) {
    console.error("deleteSession error:", error);
    return { success: false as const, error: "Failed to delete session" };
  }
}

export async function getSessionsForProject(projectId: string) {
  const user = await requireAuth();

  try {
    // Verify project ownership
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true, userId: true },
    });
    if (!project || project.userId !== user.id) {
      return { success: false as const, error: "Project not found" };
    }

    const sessions = await prisma.stitchSession.findMany({
      where: { projectId },
      include: {
        project: {
          include: {
            chart: { select: { name: true } },
          },
        },
      },
      orderBy: { date: "desc" },
    });

    const mapped: StitchSessionRow[] = sessions.map((s) => ({
      id: s.id,
      projectId: s.projectId,
      projectName: s.project.chart.name,
      date: s.date,
      stitchCount: s.stitchCount,
      timeSpentMinutes: s.timeSpentMinutes,
      photoKey: s.photoKey,
      createdAt: s.createdAt,
    }));

    return { success: true as const, sessions: mapped };
  } catch (error) {
    console.error("getSessionsForProject error:", error);
    return { success: false as const, error: "Failed to load sessions" };
  }
}

/** Ties are settled down to the id: without that, a tied session can repeat or vanish between pages. */
function sessionOrderBy({
  sort,
  dir,
}: SessionListParams): Prisma.StitchSessionOrderByWithRelationInput[] {
  const primary: Record<SessionListParams["sort"], Prisma.StitchSessionOrderByWithRelationInput> = {
    date: { date: dir },
    stitches: { stitchCount: dir },
    // A session with no time sorts as the shortest; Postgres on its own would put it above the longest
    time: { timeSpentMinutes: { sort: dir, nulls: dir === "asc" ? "first" : "last" } },
  };
  return [primary[sort], { date: "desc" }, { createdAt: "desc" }, { id: "desc" }];
}

/** The session log across all of the user's projects, one page at a time. */
export async function getAllSessions(params: SessionListInput) {
  const user = await requireAuth();

  try {
    const list = sessionListSchema.parse(params);
    const where: Prisma.StitchSessionWhereInput = { project: { userId: user.id } };

    // Counted first, so an address past the end (the last page's only session was deleted) gets the
    // last page and not an empty one
    const total = await prisma.stitchSession.count({ where });
    const totalPages = Math.ceil(total / SESSIONS_PAGE_SIZE);
    const page = Math.min(list.page, Math.max(1, totalPages));

    const sessions = await prisma.stitchSession.findMany({
      where,
      select: {
        id: true,
        projectId: true,
        date: true,
        stitchCount: true,
        timeSpentMinutes: true,
        photoKey: true,
        createdAt: true,
        project: { select: { chart: { select: { name: true } } } },
      },
      orderBy: sessionOrderBy(list),
      skip: (page - 1) * SESSIONS_PAGE_SIZE,
      take: SESSIONS_PAGE_SIZE,
    });

    const mapped: StitchSessionRow[] = sessions.map((s) => ({
      id: s.id,
      projectId: s.projectId,
      projectName: s.project.chart.name,
      date: s.date,
      stitchCount: s.stitchCount,
      timeSpentMinutes: s.timeSpentMinutes,
      photoKey: s.photoKey,
      createdAt: s.createdAt,
    }));

    return { success: true as const, sessions: mapped, total, page, totalPages };
  } catch (error) {
    console.error("getAllSessions error:", error);
    return { success: false as const, error: "Failed to load sessions" };
  }
}

// Wrapped with React cache() to deduplicate within a single request
// (layout.tsx + page.tsx both call this — cache ensures only one DB query)

export const getActiveProjectsForPicker = cache(async function getActiveProjectsForPicker() {
  const user = await requireAuth();

  try {
    const projects = await prisma.project.findMany({
      where: {
        userId: user.id,
        status: { in: [...ACTIVE_STATUSES] },
      },
      include: {
        chart: {
          select: {
            id: true,
            name: true,
            coverThumbnailUrl: true,
            stitchCount: true,
            stitchesWide: true,
            stitchesHigh: true,
          },
        },
      },
      orderBy: { chart: { name: "asc" } },
    });

    const mapped: ActiveProjectForPicker[] = projects.map((p) => ({
      projectId: p.id,
      chartId: p.chart.id,
      chartName: p.chart.name,
      coverThumbnailUrl: p.chart.coverThumbnailUrl,
      status: p.status,
      stitchesCompleted: p.stitchesCompleted,
      totalStitches: chartTotalStitches(p.chart),
    }));

    return { success: true as const, projects: mapped };
  } catch (error) {
    console.error("getActiveProjectsForPicker error:", error);
    return { success: false as const, error: "Failed to load projects" };
  }
});

export async function getProjectSessionStats(projectId: string) {
  const user = await requireAuth();

  try {
    // Verify project ownership
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true, userId: true },
    });
    if (!project || project.userId !== user.id) {
      return { success: false as const, error: "Project not found" };
    }

    const aggregation = await prisma.stitchSession.aggregate({
      where: { projectId },
      _sum: { stitchCount: true },
      _count: { id: true },
      _min: { date: true },
    });

    const totalStitches = aggregation._sum.stitchCount ?? 0;
    const sessionsLogged = aggregation._count.id;
    const avgPerSession = sessionsLogged > 0 ? Math.round(totalStitches / sessionsLogged) : 0;
    const activeSince = aggregation._min.date ?? null;

    const stats: ProjectSessionStats = {
      totalStitches,
      sessionsLogged,
      avgPerSession,
      activeSince,
    };

    return { success: true as const, stats };
  } catch (error) {
    console.error("getProjectSessionStats error:", error);
    return { success: false as const, error: "Failed to load session stats" };
  }
}
