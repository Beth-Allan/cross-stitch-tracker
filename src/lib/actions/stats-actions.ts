"use server";

import { z } from "zod";
import { requireAuth } from "@/lib/auth-guard";
import { getCalendarDays, getDailyBreakdown, getMonthlyTotals } from "@/lib/queries/stats";
import type { CalendarDayData, DailyBreakdownEntry, MonthlyTotal } from "@/types/stats";
import { firstValidationMessage } from "@/lib/utils/action-errors";
import { MAX_STATS_YEAR, MIN_STATS_YEAR } from "@/lib/utils/stats-years";
import { ZOD3_WORDING } from "@/lib/validations/fields";

const yearField = z
  .number()
  .int()
  .min(MIN_STATS_YEAR, ZOD3_WORDING.atLeast(MIN_STATS_YEAR))
  .max(MAX_STATS_YEAR, ZOD3_WORDING.atMost(MAX_STATS_YEAR));

const monthYearSchema = z.object({
  month: z.number().int().min(1).max(12),
  year: yearField,
});

const yearSchema = z.object({ year: yearField });

type StatsResult<T> = { success: true; data: T } | { success: false; error: string };

export async function fetchCalendarMonth(
  month: number,
  year: number,
): Promise<StatsResult<CalendarDayData[]>> {
  const user = await requireAuth();

  try {
    const parsed = monthYearSchema.parse({ month, year });
    const data = await getCalendarDays(user.id, parsed.month, parsed.year);
    return { success: true, data };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: firstValidationMessage(error) };
    }
    console.error(
      "fetchCalendarMonth error:",
      error instanceof Error ? error.message : String(error),
    );
    return { success: false, error: "Failed to load calendar data" };
  }
}

export async function fetchDailyBreakdown(
  month: number,
  year: number,
): Promise<StatsResult<DailyBreakdownEntry[]>> {
  const user = await requireAuth();

  try {
    const parsed = monthYearSchema.parse({ month, year });
    const data = await getDailyBreakdown(user.id, parsed.month, parsed.year);
    return { success: true, data };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: firstValidationMessage(error) };
    }
    console.error(
      "fetchDailyBreakdown error:",
      error instanceof Error ? error.message : String(error),
    );
    return { success: false, error: "Failed to load breakdown data" };
  }
}

export async function fetchMonthlyTotals(year: number): Promise<StatsResult<MonthlyTotal[]>> {
  const user = await requireAuth();

  try {
    const parsed = yearSchema.parse({ year });
    const data = await getMonthlyTotals(user.id, parsed.year);
    return { success: true, data };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: firstValidationMessage(error) };
    }
    console.error(
      "fetchMonthlyTotals error:",
      error instanceof Error ? error.message : String(error),
    );
    return { success: false, error: "Failed to load monthly data" };
  }
}
