import { prisma } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import { toCalendarDate } from "@/lib/utils/calendar-date";

/*
 * Figures over every day a user has stitched, worked out in the database: a session table that grows
 * for years must not be read into the app to answer one number. Prisma's own API cannot group by
 * calendar day or find runs of days, hence the raw SQL.
 *
 * SAFETY, for every query here: values reach Postgres only as bound parameters, never as text, and
 * `ownSessions` is the one source of rows, which is where the ownership check lives.
 */

interface SessionFilter {
  /** Only sessions from `gte` up to, not including, `lt`: calendar dates as UTC midnights. */
  range?: { gte: Date; lt: Date } | null;
  /** A calendar date (`YYYY-MM-DD`) to leave out. */
  exceptDay?: string;
}

/**
 * The user's sessions as `day` and `stitches`. `date` is a timestamp without a timezone holding a
 * calendar date's UTC midnight, so the cast to `date` is the calendar date whatever timezone the
 * connection has. The bounds travel as calendar dates for the same reason.
 */
function ownSessions(userId: string, { range, exceptDay }: SessionFilter = {}): Prisma.Sql {
  return Prisma.sql`
    SELECT s."date"::date AS day, s."stitchCount" AS stitches
    FROM "StitchSession" s
    JOIN "Project" p ON p."id" = s."projectId"
    WHERE p."userId" = ${userId}
    ${
      range
        ? Prisma.sql`AND s."date" >= ${toCalendarDate(range.gte)}::date
                     AND s."date" < ${toCalendarDate(range.lt)}::date`
        : Prisma.empty
    }
    ${exceptDay ? Prisma.sql`AND s."date"::date <> ${exceptDay}::date` : Prisma.empty}
  `;
}

/** The day with the most stitches, the latest one on a tie; null when there are no sessions. */
export async function getBestStitchingDay(
  userId: string,
  filter?: SessionFilter,
): Promise<{ day: string; total: number } | null> {
  const rows = await prisma.$queryRaw<{ day: string; total: number }[]>`
    SELECT to_char(day, 'YYYY-MM-DD') AS day, SUM(stitches)::float8 AS total
    FROM (${ownSessions(userId, filter)}) sessions
    GROUP BY sessions.day
    ORDER BY SUM(stitches) DESC, sessions.day DESC
    LIMIT 1
  `;
  return rows[0] ?? null;
}

export interface StreakLengths {
  /** Days in the longest run of consecutive stitching days. */
  longest: number;
  /** Days in the most recent run. */
  latest: number;
  /** The calendar date the most recent run ends on. */
  lastDay: string;
}

/**
 * Runs of consecutive stitching days, or null when there are no sessions. Numbering the distinct
 * days in order and taking each day less its number gives every day of one run the same date.
 */
export async function getStreakLengths(
  userId: string,
  filter?: SessionFilter,
): Promise<StreakLengths | null> {
  const rows = await prisma.$queryRaw<StreakLengths[]>`
    WITH days AS (
      SELECT DISTINCT day FROM (${ownSessions(userId, filter)}) sessions
    ),
    numbered AS (
      SELECT day, day - (ROW_NUMBER() OVER (ORDER BY day))::int AS run FROM days
    ),
    runs AS (
      SELECT MAX(day) AS last_day, COUNT(*)::int AS length FROM numbered GROUP BY run
    )
    SELECT
      (MAX(length) OVER ())::int AS longest,
      length AS latest,
      to_char(last_day, 'YYYY-MM-DD') AS "lastDay"
    FROM runs
    ORDER BY last_day DESC
    LIMIT 1
  `;
  return rows[0] ?? null;
}

/** Stitches and sessions per weekday, 1 (Monday) to 7 (Sunday); a weekday never stitched is absent. */
export async function getWeekdayTotals(
  userId: string,
): Promise<{ weekday: number; stitches: number; sessions: number }[]> {
  return prisma.$queryRaw<{ weekday: number; stitches: number; sessions: number }[]>`
    SELECT
      EXTRACT(ISODOW FROM day)::int AS weekday,
      SUM(stitches)::float8 AS stitches,
      COUNT(*)::int AS sessions
    FROM (${ownSessions(userId)}) sessions
    GROUP BY 1
  `;
}
