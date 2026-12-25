import { z } from "zod";
import { optionalChoice, optionalText, wholeNumber } from "@/lib/validations/fields";

/** Exported so the name box stops at the same length. */
export const MAX_SERIES_NAME_LENGTH = 200;

export const seriesSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Series name is required")
    .max(MAX_SERIES_NAME_LENGTH, "Series name too long"),
  totalCount: wholeNumber("Total count")
    .min(1, "Total count must be at least 1")
    .nullable()
    .default(null),
  designerId: optionalChoice(),
  notes: optionalText(5000, "Notes too long"),
});

export type SeriesInput = z.input<typeof seriesSchema>;
