"use server";

import { cache } from "react";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { requireAuth } from "@/lib/auth-guard";
import { listCoverKey } from "@/lib/utils/cover-keys";
import { prisma } from "@/lib/db";
import { firstValidationMessage } from "@/lib/utils/action-errors";
import type { Prisma } from "@/generated/prisma/client";
import {
  deleteFile,
  isSessionsOwnPhoto,
  processAndStoreImage,
} from "@/lib/actions/storage/image-storage";
import { findOwnedProject } from "@/lib/queries/project-owner";
import { loadPartStitches } from "@/lib/queries/part-stitches";
import { detectBrokenRecords } from "@/lib/queries/stats/record-detection";
import { latestCalendarDateAnywhere, parseCalendarDate } from "@/lib/utils/calendar-date";
import { partsForLogging, PARTS_ORDER, STITCHED_PART_SELECT } from "@/lib/utils/logging-parts";
import { sessionOrderBy } from "@/lib/utils/session-order";
import { sumOfStitches } from "@/lib/utils/session-parts";
import {
  chartTotalStitches,
  PART_SIZE_SELECT,
  PROJECT_PARTS_SELECT,
  type ProjectParts,
  type SizeFigures,
} from "@/lib/utils/size-category";
import { formatNumber } from "@/lib/utils/format-number";
import { partIdSchema } from "@/lib/validations/part";
import {
  giveSessionsSchema,
  sessionFormSchema,
  sessionListSchema,
} from "@/lib/validations/session";
import type {
  GiveSessionsInput,
  SessionFormInput,
  SessionListInput,
} from "@/lib/validations/session";
import type {
  StitchSessionRow,
  ActiveProjectForPicker,
  ProjectSessionStats,
  SessionPartStitches,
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

const FOREIGN_PHOTO_ERROR =
  "The session was not saved. That photo does not belong to it. Choose the photo again, then save.";

const PART_NOT_ON_PROJECT =
  "One of those parts is no longer on this project. Reload the page and try again.";

const SESSION_NOT_ON_PROJECT =
  "One of those sessions is no longer on this project. Reload the page and try again.";

/** What both writes read of the project: its size for the over-total warning, and whose parts it has. */
const LOGGED_PROJECT_SELECT = {
  id: true,
  userId: true,
  chartId: true,
  startingStitches: true,
  stitchesCompleted: true,
  chart: { select: PART_SIZE_SELECT },
  ...PROJECT_PARTS_SELECT,
  parts: { select: { id: true, ...PART_SIZE_SELECT } },
} satisfies Prisma.ProjectSelect;

const SESSION_PARTS_SELECT = {
  orderBy: PARTS_ORDER.map((part) => ({ part })),
  select: { partId: true, stitches: true },
} satisfies Prisma.StitchSession$partsArgs;

/** The database refuses another project's part too, but could not say which mistake it was. */
function allOnProject(parts: SessionPartStitches[], project: { parts: { id: string }[] }): boolean {
  return parts.every(({ partId }) => project.parts.some(({ id }) => id === partId));
}

/** An edit's total fell under the split it left alone, so the whole write is undone. */
class SplitOverTotalError extends Error {
  constructor(sum: number) {
    super(
      `This session's parts add up to ${formatNumber(sum)}, more than its total. Reload the page and try again.`,
    );
  }
}

const ACTIVE_STATUSES = ["IN_PROGRESS", "ON_HOLD", "KITTING", "KITTED"] as const;

// A session belongs to the date where Beth is (SES-002), which the server cannot know, so it
// refuses only a date no place on Earth has reached. The logging box, which runs on her device,
// refuses anything past her own today.
function isFutureDate(date: string): boolean {
  return date > latestCalendarDateAnywhere();
}

function exceedsTotal(stitches: number, project: ProjectParts & { chart: SizeFigures }): boolean {
  const total = chartTotalStitches(project.chart, project);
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
      select: LOGGED_PROJECT_SELECT,
    });
    if (!project || project.userId !== user.id) {
      return { success: false as const, error: "Project not found" };
    }

    const parts = validated.parts ?? [];
    if (!allOnProject(parts, project)) {
      return { success: false as const, error: PART_NOT_ON_PROJECT };
    }

    if (!(await isSessionsOwnPhoto(validated.photoKey, null, user.id))) {
      return { success: false as const, error: FOREIGN_PHOTO_ERROR };
    }

    const session = await prisma.$transaction(async (tx) => {
      const created = await tx.stitchSession.create({
        data: {
          projectId: validated.projectId,
          date: parseCalendarDate(validated.date),
          stitchCount: validated.stitchCount,
          timeSpentMinutes: validated.timeSpentMinutes,
          photoKey: validated.photoKey,
          parts: { create: parts },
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
          console.warn(
            "Image optimization skipped for session photo — using raw image:",
            result.error,
          );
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
    if (exceedsTotal(project.stitchesCompleted + validated.stitchCount, project)) {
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
        project: { select: LOGGED_PROJECT_SELECT },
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

    const { parts } = validated;
    if (parts && !allOnProject(parts, existing.project)) {
      return { success: false as const, error: PART_NOT_ON_PROJECT };
    }

    if (!(await isSessionsOwnPhoto(validated.photoKey, existing.photoKey, user.id))) {
      return { success: false as const, error: FOREIGN_PHOTO_ERROR };
    }

    const session = await prisma.$transaction(async (tx) => {
      const updated = await tx.stitchSession.update({
        where: { id: sessionId },
        data: {
          date: parseCalendarDate(validated.date),
          stitchCount: validated.stitchCount,
          timeSpentMinutes: validated.timeSpentMinutes,
          photoKey: validated.photoKey,
          ...(parts && { parts: { deleteMany: {}, create: parts } }),
        },
        include: { parts: SESSION_PARTS_SELECT },
      });

      // Read back from the write, whose hold on the session keeps another tab's split out until
      // this one is saved
      const given = sumOfStitches(updated.parts);
      if (given > validated.stitchCount) throw new SplitOverTotalError(given);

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
          console.warn(
            "Image optimization skipped for session photo — using raw image:",
            result.error,
          );
        }
      } catch (err) {
        console.warn("Session photo optimization failed:", err);
      }
    }

    let warning: "overTotal" | undefined;
    const stitchDelta = validated.stitchCount - existing.stitchCount;
    if (exceedsTotal(existing.project.stitchesCompleted + stitchDelta, existing.project)) {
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
    if (error instanceof SplitOverTotalError) {
      return { success: false as const, error: error.message };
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

/**
 * Gives whole sessions to one part, in place of whatever parts they were for. Nothing else about a
 * session changes, so the project's progress does not either.
 */
export async function giveSessionsToPart(projectId: string, input: GiveSessionsInput) {
  const user = await requireAuth();

  try {
    const id = partIdSchema.parse(projectId);
    const { partId, sessionIds } = giveSessionsSchema.parse(input);

    const project = await prisma.project.findUnique({
      where: { id },
      select: {
        userId: true,
        chartId: true,
        parts: { where: { id: partId }, select: { id: true } },
      },
    });
    if (!project || project.userId !== user.id) {
      return { success: false as const, error: "Project not found" };
    }
    if (project.parts.length === 0) {
      return { success: false as const, error: PART_NOT_ON_PROJECT };
    }

    const wanted = [...new Set(sessionIds)];
    const given = await prisma.$transaction(async (tx) => {
      // Held, so an edit in another tab cannot change a session's total or split halfway through.
      // Safe as raw SQL: both values are bound parameters, and the project is checked to be hers.
      const sessions = await tx.$queryRaw<{ id: string; stitchCount: number }[]>`
        SELECT "id", "stitchCount" FROM "StitchSession"
        WHERE "projectId" = ${id} AND "id" = ANY(${wanted})
        ORDER BY "id" FOR NO KEY UPDATE`;
      if (sessions.length !== wanted.length) return false;

      await tx.stitchSessionPart.deleteMany({ where: { sessionId: { in: wanted } } });
      await tx.stitchSessionPart.createMany({
        data: sessions.map((session) => ({
          projectId: id,
          sessionId: session.id,
          partId,
          stitches: session.stitchCount,
        })),
      });
      return true;
    });
    if (!given) return { success: false as const, error: SESSION_NOT_ON_PROJECT };

    revalidatePath(`/charts/${project.chartId}`);
    revalidatePath("/sessions");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    console.error("giveSessionsToPart error:", error);
    return { success: false as const, error: "Failed to give the sessions to that part" };
  }
}

export async function getSessionsForProject(projectId: string) {
  const user = await requireAuth();

  try {
    const project = await findOwnedProject(projectId, user.id);
    if (!project) {
      return { success: false as const, error: "Project not found" };
    }

    const sessions = await prisma.stitchSession.findMany({
      where: { projectId },
      select: {
        id: true,
        projectId: true,
        date: true,
        stitchCount: true,
        timeSpentMinutes: true,
        photoKey: true,
        createdAt: true,
        parts: SESSION_PARTS_SELECT,
      },
      orderBy: { date: "desc" },
    });

    const mapped: StitchSessionRow[] = sessions.map((s) => ({
      id: s.id,
      projectId: s.projectId,
      projectName: project.chartName,
      date: s.date,
      stitchCount: s.stitchCount,
      timeSpentMinutes: s.timeSpentMinutes,
      photoKey: s.photoKey,
      createdAt: s.createdAt,
      parts: s.parts,
    }));

    return { success: true as const, sessions: mapped };
  } catch (error) {
    console.error("getSessionsForProject error:", error);
    return { success: false as const, error: "Failed to load sessions" };
  }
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
        parts: SESSION_PARTS_SELECT,
        project: {
          select: {
            chart: { select: { name: true } },
            parts: {
              orderBy: PARTS_ORDER,
              select: { ...STITCHED_PART_SELECT, ...PART_SIZE_SELECT },
            },
          },
        },
      },
      orderBy: sessionOrderBy(list),
      skip: (page - 1) * SESSIONS_PAGE_SIZE,
      take: SESSIONS_PAGE_SIZE,
    });

    const withStitches = await loadPartStitches(
      user.id,
      sessions.flatMap((s) => s.project.parts),
    );

    const mapped: StitchSessionRow[] = sessions.map((s) => ({
      id: s.id,
      projectId: s.projectId,
      projectName: s.project.chart.name,
      date: s.date,
      stitchCount: s.stitchCount,
      timeSpentMinutes: s.timeSpentMinutes,
      photoKey: s.photoKey,
      createdAt: s.createdAt,
      parts: s.parts,
      projectParts: partsForLogging(withStitches(s.project.parts)),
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
            coverImageUrl: true,
            coverThumbnailUrl: true,
            stitchCount: true,
            stitchesWide: true,
            stitchesHigh: true,
          },
        },
        parts: { orderBy: PARTS_ORDER, select: { ...STITCHED_PART_SELECT, ...PART_SIZE_SELECT } },
      },
      orderBy: { chart: { name: "asc" } },
    });

    const withStitches = await loadPartStitches(
      user.id,
      projects.flatMap((p) => p.parts),
    );

    const mapped: ActiveProjectForPicker[] = projects.map((p) => ({
      projectId: p.id,
      chartId: p.chart.id,
      chartName: p.chart.name,
      coverThumbnailUrl: listCoverKey(p.chart),
      status: p.status,
      stitchesCompleted: p.stitchesCompleted,
      totalStitches: chartTotalStitches(p.chart, p),
      parts: partsForLogging(withStitches(p.parts)),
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
    const project = await findOwnedProject(projectId, user.id);
    if (!project) {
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
