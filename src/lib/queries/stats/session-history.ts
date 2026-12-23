import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/db";
import { toCalendarDate } from "@/lib/utils/calendar-date";
import { sessionOrderBy } from "@/lib/utils/session-order";
import { STATS_CACHE_VOLATILE } from "./utils";
import type { Prisma } from "@/generated/prisma/client";
import type { SessionListParams } from "@/lib/validations/session";
import type { SessionHistoryData } from "@/types/stats";

const PAGE_SIZE = 25;

async function computeSessionHistoryPage(
  where: Prisma.StitchSessionWhereInput,
  { page, sort, dir }: SessionListParams,
): Promise<Pick<SessionHistoryData, "sessions">> {
  try {
    const sessions = await prisma.stitchSession.findMany({
      where,
      orderBy: sessionOrderBy({ sort, dir }),
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        project: {
          select: { id: true, chartId: true, chart: { select: { name: true } } },
        },
      },
    });

    return {
      sessions: sessions.map((s) => ({
        id: s.id,
        date: toCalendarDate(s.date),
        projectId: s.project.id,
        chartId: s.project.chartId,
        projectName: s.project.chart.name,
        stitchCount: s.stitchCount,
        timeSpentMinutes: s.timeSpentMinutes,
        hasPhoto: !!s.photoKey,
      })),
    };
  } catch (error) {
    console.error("[stats] computeSessionHistoryPage failed:", { where, page, sort, dir, error });
    throw error;
  }
}

/**
 * `project` and `rawPage` come from the page's address, so they can be anything. Each joins the
 * cache key only once it is known to be real, one of the user's projects and a page that exists;
 * otherwise every made-up value would leave an entry.
 */
export async function getSessionHistory(
  userId: string,
  rawPage: number,
  sort: SessionListParams["sort"],
  dir: SessionListParams["dir"],
  project: string | null,
): Promise<SessionHistoryData> {
  const page = Math.max(1, rawPage);
  const projectId = project === "all" ? null : project;

  if (projectId) {
    const owned = await prisma.project.findUnique({
      where: { id: projectId, userId },
      select: { id: true },
    });
    if (!owned) {
      return { sessions: [], total: 0, page, pageSize: PAGE_SIZE, totalPages: 0 };
    }
  }

  const where: Prisma.StitchSessionWhereInput = {
    project: { userId },
    ...(projectId ? { projectId } : {}),
  };
  const total = await prisma.stitchSession.count({ where });
  const totalPages = Math.ceil(total / PAGE_SIZE);

  // Past the end there is nothing to read: the table sees the page count and moves to the last page
  if (page > Math.max(1, totalPages)) {
    return { sessions: [], total, page, pageSize: PAGE_SIZE, totalPages };
  }

  const { sessions } = await unstable_cache(
    () => computeSessionHistoryPage(where, { page, sort, dir }),
    [`stats-sessions-${userId}-${page}-${sort}-${dir}-${projectId ?? "all"}`],
    { tags: ["stats"], revalidate: STATS_CACHE_VOLATILE },
  )();

  return { sessions, total, page, pageSize: PAGE_SIZE, totalPages };
}
