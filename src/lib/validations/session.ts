import { z } from "zod";
import { parseCalendarDate } from "@/lib/utils/calendar-date";

export const sessionFormSchema = z.object({
  projectId: z.string().trim().min(1, "Project is required"),
  // A session date is a calendar date, never an instant (docs/ARCHITECTURE.md).
  // "Not in the future" depends on the clock, so it lives in the action and the
  // logging box rather than in this shape check.
  date: z.string().refine((val) => {
    try {
      parseCalendarDate(val);
      return true;
    } catch {
      return false;
    }
  }, "Invalid date"),
  stitchCount: z
    .number()
    .int("Stitch count must be a whole number")
    .min(1, "Stitch count must be at least 1"),
  timeSpentMinutes: z.number().int().min(0, "Time cannot be negative").nullable().default(null),
  photoKey: z.string().nullable().default(null),
});

export type SessionFormInput = z.input<typeof sessionFormSchema>;

export const SESSION_SORT_FIELDS = ["date", "stitches", "time"] as const;
export const SESSION_SORT_DIRS = ["asc", "desc"] as const;

/** Which page of the session log, in what order. It comes from an address, so nonsense means the default. */
export const sessionListSchema = z.object({
  page: z.number().int().min(1).catch(1),
  sort: z.enum(SESSION_SORT_FIELDS).catch("date"),
  dir: z.enum(SESSION_SORT_DIRS).catch("desc"),
});

export type SessionListInput = z.input<typeof sessionListSchema>;
export type SessionListParams = z.output<typeof sessionListSchema>;
