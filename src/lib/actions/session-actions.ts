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
import { writeThenRecalculate } from "@/lib/actions/project-progress";
import { findOwnedProject } from "@/lib/queries/project-owner";
import { loadPartFigures } from "@/lib/queries/part-stitches";
import { detectBrokenRecords } from "@/lib/queries/stats/record-detection";
import { latestCalendarDateAnywhere, parseCalendarDate } from "@/lib/utils/calendar-date";
import { partsForLogging, PART_FIGURES_SELECT, PARTS_ORDER } from "@/lib/utils/logging-parts";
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

const FOREIGN_PHOTO_ERROR =
  "The session was not saved. That photo does not belong to it. Choose the photo again, then save.";

const PART_NOT_ON_PROJECT =
  "One of those parts is no longer on this project. Reload the page and try again.";

const SESSION_NOT_ON_PROJECT =
  "One of those sessions is no longer on this project. Reload the page and try again.";

const SESSION_IS_EMPTY =
  "One of those sessions has 0 stitches, so there is nothing to give. Edit its stitches or leave it out, then try again.";

/** What both writes read of the project: whose it is, and its size for the over-total warning. */
const LOGGED_PROJECT_SELECT = {
  id: true,
  userId: true,
  chartId: true,
  chart: { select: PART_SIZE_SELECT },
  ...PROJECT_PARTS_SELECT,
} satisfies Prisma.ProjectSelect;

const SESSION_PARTS_SELECT = {
  orderBy: PARTS_ORDER.map((part) => ({ part })),
  select: { partId: true, stitches: true },
} satisfies Prisma.StitchSession$partsArgs;

/** Thrown inside the transaction, so the whole write is undone. The message is one to show her. */
class SessionRefusedError extends Error {}

/**
 * Refuses a part that is not on the project. Asked once the project is held, which a part's removal
 * waits for, so none can go before the save. The database refuses one too, but could not say why.
 */
async function requirePartsOnProject(
  tx: Prisma.TransactionClient,
  projectId: string,
  parts: Pick<SessionPartStitches, "partId">[],
): Promise<void> {
  if (parts.length === 0) return;
  const found = await tx.projectPart.count({
    where: { projectId, id: { in: parts.map(({ partId }) => partId) } },
  });
  if (found !== parts.length) throw new SessionRefusedError(PART_NOT_ON_PROJECT);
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

    if (!(await isSessionsOwnPhoto(validated.photoKey, null, user.id))) {
      return { success: false as const, error: FOREIGN_PHOTO_ERROR };
    }

    const parts = validated.parts ?? [];
    const { result: session, progress } = await writeThenRecalculate(project.id, async (tx) => {
      await requirePartsOnProject(tx, project.id, parts);
      return tx.stitchSession.create({
        data: {
          projectId: validated.projectId,
          date: parseCalendarDate(validated.date),
          stitchCount: validated.stitchCount,
          timeSpentMinutes: validated.timeSpentMinutes,
          photoKey: validated.photoKey,
          parts: { create: parts },
        },
      });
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
    if (exceedsTotal(progress, project)) {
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
    if (error instanceof SessionRefusedError) {
      return { success: false as const, error: error.message };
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

    if (!(await isSessionsOwnPhoto(validated.photoKey, existing.photoKey, user.id))) {
      return { success: false as const, error: FOREIGN_PHOTO_ERROR };
    }

    const { parts } = validated;
    const { result: session, progress } = await writeThenRecalculate(projectId, async (tx) => {
      await requirePartsOnProject(tx, projectId, parts ?? []);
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
      if (given > validated.stitchCount) {
        throw new SessionRefusedError(
          `This session's parts add up to ${formatNumber(given)}, more than its total. Reload the page and try again.`,
        );
      }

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
    if (exceedsTotal(progress, existing.project)) {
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
    if (error instanceof SessionRefusedError) {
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
          select: { id: true, userId: true, chartId: true },
        },
      },
    });
    if (!existing || !existing.project || existing.project.userId !== user.id) {
      return { success: false as const, error: "Session not found" };
    }

    const projectId = existing.project.id;
    const chartId = existing.project.chartId;

    await writeThenRecalculate(projectId, (tx) =>
      tx.stitchSession.delete({ where: { id: sessionId } }),
    );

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
 * session changes, but the project's progress can: a finished part's top-up shrinks as its sessions
 * fill it in.
 */
export async function giveSessionsToPart(projectId: string, input: GiveSessionsInput) {
  const user = await requireAuth();

  try {
    const id = partIdSchema.parse(projectId);
    const { partId, sessionIds } = giveSessionsSchema.parse(input);

    const project = await prisma.project.findUnique({
      where: { id },
      select: { userId: true, chartId: true },
    });
    if (!project || project.userId !== user.id) {
      return { success: false as const, error: "Project not found" };
    }

    const wanted = [...new Set(sessionIds)];
    await writeThenRecalculate(id, async (tx) => {
      await requirePartsOnProject(tx, id, [{ partId }]);
      // Held, so an edit in another tab cannot change a session's total or split halfway through.
      // Safe as raw SQL: both values are bound parameters, and the project is checked to be hers.
      const sessions = await tx.$queryRaw<{ id: string; stitchCount: number }[]>`
        SELECT "id", "stitchCount" FROM "StitchSession"
        WHERE "projectId" = ${id} AND "id" = ANY(${wanted})
        ORDER BY "id" FOR NO KEY UPDATE`;
      if (sessions.length !== wanted.length) throw new SessionRefusedError(SESSION_NOT_ON_PROJECT);
      // The form asks for at least 1, so a row like this came in some other way
      if (sessions.some(({ stitchCount }) => stitchCount < 1)) {
        throw new SessionRefusedError(SESSION_IS_EMPTY);
      }

      await tx.stitchSessionPart.deleteMany({ where: { sessionId: { in: wanted } } });
      await tx.stitchSessionPart.createMany({
        data: sessions.map((session) => ({
          projectId: id,
          sessionId: session.id,
          partId,
          stitches: session.stitchCount,
        })),
      });
    });

    revalidatePath(`/charts/${project.chartId}`);
    revalidatePath("/sessions");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    if (error instanceof SessionRefusedError) {
      return { success: false as const, error: error.message };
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
            id: true,
            userId: true,
            startingStitches: true,
            chart: { select: { name: true } },
            parts: { orderBy: PARTS_ORDER, select: PART_FIGURES_SELECT },
          },
        },
      },
      orderBy: sessionOrderBy(list),
      skip: (page - 1) * SESSIONS_PAGE_SIZE,
      take: SESSIONS_PAGE_SIZE,
    });

    const withFigures = await loadPartFigures(
      user.id,
      sessions.map((s) => s.project),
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
      projectParts: partsForLogging(withFigures(s.project.parts)),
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
        parts: { orderBy: PARTS_ORDER, select: PART_FIGURES_SELECT },
      },
      orderBy: { chart: { name: "asc" } },
    });

    const withFigures = await loadPartFigures(user.id, projects);

    const mapped: ActiveProjectForPicker[] = projects.map((p) => ({
      projectId: p.id,
      chartId: p.chart.id,
      chartName: p.chart.name,
      coverThumbnailUrl: listCoverKey(p.chart),
      status: p.status,
      stitchesCompleted: p.stitchesCompleted,
      totalStitches: chartTotalStitches(p.chart, p),
      parts: partsForLogging(withFigures(p.parts)),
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
