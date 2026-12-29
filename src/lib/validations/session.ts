import { z } from "zod";
import { wholeNumber } from "@/lib/validations/fields";
import { partIdSchema } from "@/lib/validations/part";
import { isCalendarDate } from "@/lib/utils/calendar-date";
import { sumOfStitches } from "@/lib/utils/session-parts";

const stitches = wholeNumber("Stitch count").min(1, "Stitch count must be at least 1");

/** What a session gave each part. Left out, an edit keeps what is saved; empty, no part is given any. */
const partStitches = z
  .array(z.object({ partId: partIdSchema, stitches }))
  .refine(
    (parts) => new Set(parts.map(({ partId }) => partId)).size === parts.length,
    "A part is listed twice",
  )
  .optional();

export const sessionFormSchema = z
  .object({
    projectId: z.string().trim().min(1, "Project is required"),
    // A session date is a calendar date, never an instant (docs/ARCHITECTURE.md).
    // "Not in the future" depends on the clock, so it lives in the action and the
    // logging box rather than in this shape check.
    date: z.string().refine(isCalendarDate, "Invalid date"),
    /** The session's whole total, whatever part of it went to which part. */
    stitchCount: stitches,
    parts: partStitches,
    timeSpentMinutes: wholeNumber("Time spent")
      .min(0, "Time cannot be negative")
      .nullable()
      .default(null),
    photoKey: z.string().nullable().default(null),
  })
  .refine(({ parts, stitchCount }) => sumOfStitches(parts ?? []) <= stitchCount, {
    path: ["parts"],
    message: "The parts add up to more than this session's total",
  });

/** A bound on one request, not on a project: more can be given after. */
const MAX_SESSIONS_PER_GIVE = 1000;

/** Whole sessions given to one part. */
export const giveSessionsSchema = z.object({
  partId: partIdSchema,
  sessionIds: z
    .array(partIdSchema)
    .min(1, "Pick at least one session")
    .max(MAX_SESSIONS_PER_GIVE, "You can give up to 1,000 sessions at a time"),
});

export type GiveSessionsInput = z.input<typeof giveSessionsSchema>;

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
