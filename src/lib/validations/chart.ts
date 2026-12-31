import { z } from "zod";
import type { ProjectStatus } from "@/generated/prisma/client";
import { KIT_CANNOT_SHARE } from "@/lib/utils/shared-projects";
import { PROJECT_STATUSES } from "@/lib/utils/status";
import {
  optionalDateBox,
  optionalChoice,
  optionalChoiceKeptWhenLeftOut,
  optionalText,
  optionalUrl,
  wholeNumber,
} from "@/lib/validations/fields";
import { sharesWithSchema } from "@/lib/validations/shared-projects";
import { updateProjectSettingsSchema } from "@/lib/validations/supply";
import { parseStorageKey } from "@/lib/validations/upload";

/**
 * A stored key is only ever one of this app's own objects in one category. Kept
 * here rather than trusted downstream: whatever this schema accepts is what ends
 * up presigned for the browser and handed to the image pipeline.
 */
function storageKeyIn(category: "covers" | "files") {
  return z
    .string()
    .min(1)
    .refine((value) => parseStorageKey(value)?.category === category, "Invalid storage key");
}

/**
 * Beth's ceiling (2026-10-25): far above any real tagging, and a bound on how much a
 * single request makes the parser walk. Exported so the chart form names the
 * same number the server enforces.
 */
export const MAX_GENRES_PER_CHART = 50;
export const TOO_MANY_GENRES = `A chart can have at most ${MAX_GENRES_PER_CHART} genres`;

/** Beth's ceiling (2026-12-24): room for a long paper chart photographed page by page. */
export const MAX_FILES_PER_NEW_CHART = 50;
export const TOO_MANY_FILES = `A new chart can have at most ${MAX_FILES_PER_NEW_CHART} files. Add the rest from the chart's page once it is saved.`;

/** The text limits, exported so a box stops at the same length its schema does. */
export const MAX_CHART_NAME_LENGTH = 200;
export const MAX_CHART_NOTES_LENGTH = 5000;

/** Longer than any id the app makes, and a bound on what reaches the database. */
const MAX_ID_LENGTH = 64;
const INVALID_GENRE = "Invalid genre";

export const chartFormSchema = z.object({
  chart: z
    .object({
      name: z
        .string()
        .trim()
        .min(1, "Chart name is required")
        .max(MAX_CHART_NAME_LENGTH, "Chart name too long"),
      designerId: optionalChoice(),
      seriesId: optionalChoice(),
      coverImageUrl: storageKeyIn("covers").nullable().default(null),
      coverThumbnailUrl: storageKeyIn("covers").nullable().default(null),
      // No size or type: the create actions read both back off the stored object,
      // because what a client says about its own upload is not evidence.
      fileKeys: z
        .array(
          z.object({
            key: storageKeyIn("files"),
            filename: z.string().trim().min(1).max(255),
          }),
        )
        .max(MAX_FILES_PER_NEW_CHART, TOO_MANY_FILES)
        .default([]),
      stitchCount: wholeNumber("Stitch count").min(0).default(0),
      stitchCountApproximate: z.boolean().default(false),
      stitchesWide: wholeNumber("Width").min(0).default(0),
      stitchesHigh: wholeNumber("Height").min(0).default(0),
      genreIds: z
        .array(z.string().trim().min(1, INVALID_GENRE).max(MAX_ID_LENGTH, INVALID_GENRE))
        .max(MAX_GENRES_PER_CHART, TOO_MANY_GENRES)
        .default([]),
      isPaperChart: z.boolean().default(false),
      isFormalKit: z.boolean().default(false),
      isSAL: z.boolean().default(false),
      kitColorCount: wholeNumber("Kit color count").min(1).nullable().default(null),
      notes: optionalText(MAX_CHART_NOTES_LENGTH, "Notes too long"),
    })
    .refine((data) => data.stitchCount > 0 || (data.stitchesWide > 0 && data.stitchesHigh > 0), {
      error: "Provide stitch count or dimensions",
      path: ["stitchCount"],
    }),
  project: z
    .object({
      status: z
        .enum(PROJECT_STATUSES as unknown as [ProjectStatus, ...ProjectStatus[]])
        .default("UNSTARTED"),
      storageLocationId: optionalChoice(),
      stitchingAppId: optionalChoice(),
      // The edit screen has no fabric picker and leaves this out (keep the linked fabric).
      fabricId: optionalChoiceKeptWhenLeftOut(),
      needsOnionSkinning: z.boolean().default(false),
      startDate: optionalDateBox("Start date"),
      finishDate: optionalDateBox("Finish date"),
      ffoDate: optionalDateBox("FFO date"),
      wantToStartNext: z.boolean().default(false),
      preferredStartSeason: optionalChoice(),
      startingStitches: wholeNumber("Starting stitches").min(0).default(0),
      // Left out, an edit keeps what is saved; null means she expects no particular number.
      partsExpected: wholeNumber("Parts expected").min(1).nullable().optional(),
    })
    // Left out, a setting keeps what the project already holds — the database default on
    // create, the saved value on edit — so a form that never shows the calculator cannot reset it.
    .extend(updateProjectSettingsSchema.shape),
});

/** A chart being added, which can share supplies from the start. A saved one joins on its own page. */
export const newChartSchema = chartFormSchema
  .extend({ sharesWith: sharesWithSchema })
  .refine(({ chart, sharesWith }) => !(chart.isFormalKit && sharesWith), {
    error: KIT_CANNOT_SHARE,
    path: ["sharesWith"],
  });

export type NewChartInput = z.input<typeof newChartSchema>;
export type NewChartValidated = z.output<typeof newChartSchema>;

export type ChartFormInput = z.input<typeof chartFormSchema>;

/** The parsed payload — what the action holds after `chartFormSchema.parse`. */
export type ChartFormValidated = z.output<typeof chartFormSchema>;

const NEED_AT_LEAST_ONE = "Every supply needs at least 1";

/**
 * Validates the batch supply payload for createChartWithSupplies.
 * Each array is capped at 500 items to prevent oversized payloads.
 * supplyId must be non-empty to prevent phantom junction records.
 */
export const batchSupplySchema = z.object({
  threads: z
    .array(
      z.object({
        supplyId: z.string().min(1, "Supply ID required"),
        stitchCount: wholeNumber("Stitch count").min(0),
        /** Null when the thread's line has no known length: unknown, never a guessed 1. */
        need: wholeNumber("Need").min(1, NEED_AT_LEAST_ONE).nullable(),
        have: wholeNumber("Have").min(0).default(0),
        isNeedOverridden: z.boolean(),
      }),
    )
    .max(500)
    .default([]),
  beads: z
    .array(
      z.object({
        supplyId: z.string().min(1, "Supply ID required"),
        need: wholeNumber("Need").min(1, NEED_AT_LEAST_ONE),
        have: wholeNumber("Have").min(0).default(0),
      }),
    )
    .max(500)
    .default([]),
  specialty: z
    .array(
      z.object({
        supplyId: z.string().min(1, "Supply ID required"),
        need: wholeNumber("Need").min(1, NEED_AT_LEAST_ONE),
        have: wholeNumber("Have").min(0).default(0),
      }),
    )
    .max(500)
    .default([]),
});

export type BatchSupplyInput = z.input<typeof batchSupplySchema>;

export const designerSchema = z.object({
  name: z.string().trim().min(1, "Designer name is required").max(200, "Designer name too long"),
  website: optionalUrl(),
  notes: optionalText(5000, "Notes too long"),
});

export type DesignerInput = z.input<typeof designerSchema>;

export const genreSchema = z.object({
  name: z.string().trim().min(1, "Genre name is required").max(100, "Genre name too long"),
});

export type GenreInput = z.input<typeof genreSchema>;
