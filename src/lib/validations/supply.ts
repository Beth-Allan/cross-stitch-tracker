import { z } from "zod";
import { DEFAULT_SUPPLY_HEX } from "@/lib/constants";
import {
  optionalChoiceKeptWhenLeftOut,
  optionalTextKeptWhenLeftOut,
  optionalUrl,
  LARGEST_SAVED_NUMBER,
  tooLong,
  wholeNumber,
} from "@/lib/validations/fields";
import { usableInchesPerSkein } from "@/lib/utils/skein-calculator";
import { SKEIN_LENGTH_UNITS, skeinLengthToMm } from "@/lib/utils/skein-length";
import { StrandStructure } from "@/generated/prisma/enums";
import { plannedFabricCount } from "@/lib/validations/fabric";
import { COLOR_FAMILIES, SUPPLY_TYPES } from "@/types/supply";

/**
 * Required, not defaulted: quick-add asks rather than filing silently under NEUTRAL
 * (Beth's ruling, 2026-08-17). Only a missing or non-text value is "required" — a
 * value that was sent but is off the list keeps Zod's own message, as it did in Zod 3.
 */
const requiredColorFamily = z.enum(COLOR_FAMILIES, {
  error: (issue) => (typeof issue.input === "string" ? undefined : "Color family is required"),
});

/** The text limits, exported so a box stops at the same length its schema does. */
export const SUPPLY_TEXT_LIMITS = {
  code: 50,
  name: 200,
  description: 2000,
  substituteNote: 300,
  /** Create & Add takes a shorter code than the Supplies page does. */
  quickAddCode: 20,
} as const;

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

/**
 * A thread's or bead's colour value, or null when its maker publishes none: such a row shows an
 * empty swatch until Beth picks a colour by hand. A blank colour box is that null. The key is
 * still required, so an update that leaves it out is an error rather than a colour wiped.
 */
const publishedColor = z
  .string()
  .trim()
  .transform((value) => (value === "" ? null : value))
  .nullable()
  .refine((value) => value === null || HEX_COLOR.test(value), {
    message: "Must be a valid hex color (e.g., #FF5733)",
  });

/** A colour family, or null — "Unclassified" — which is what the blank choice in a picker sends. */
const optionalColorFamily = z
  .enum(COLOR_FAMILIES)
  .or(z.literal("").transform(() => null))
  .nullable();

const LENGTH_MESSAGE = "Enter the length as a number above zero, or leave it blank.";
const CUT_MESSAGE = "Enter the cut in whole inches, or leave it blank.";

/** A number box as the form sends it: the text typed, blank meaning unknown. */
function numberBox(message: string) {
  return z
    .string()
    .trim()
    .transform((value, ctx) => {
      if (value === "") return null;
      const number = Number(value);
      if (!Number.isFinite(number) || number <= 0) {
        ctx.addIssue({ code: "custom", message });
        return z.NEVER;
      }
      return number;
    });
}

/**
 * A thread line as the brand form edits it. Any field left blank
 * is unknown and the calculator gives no figure for the line (THR-011); the form offers no default
 * strand structure (Q-009). A length is typed in metres or yards and saved in whole millimetres.
 */
const threadLineSchema = z
  .object({
    /** A saved line's id; a line without one is new. */
    id: z.string().min(1).optional(),
    name: z.string().trim().max(100, "A line name can be at most 100 characters."),
    skeinLength: numberBox(LENGTH_MESSAGE),
    skeinLengthUnit: z.enum(SKEIN_LENGTH_UNITS),
    strandStructure: z
      .enum(StrandStructure)
      .or(z.literal("").transform(() => null))
      .nullable(),
    cutLengthInches: numberBox(CUT_MESSAGE).refine(
      (value) => value === null || Number.isInteger(value),
      CUT_MESSAGE,
    ),
  })
  .transform(({ skeinLength, skeinLengthUnit, ...line }, ctx) => {
    const skeinLengthMm =
      skeinLength === null ? null : skeinLengthToMm(skeinLength, skeinLengthUnit);
    if (skeinLengthMm !== null && skeinLengthMm < 1) {
      ctx.addIssue({ code: "custom", message: LENGTH_MESSAGE, path: ["skeinLength"] });
      return z.NEVER;
    }
    if (skeinLengthMm !== null && skeinLengthMm > LARGEST_SAVED_NUMBER) {
      ctx.addIssue({
        code: "custom",
        message: "That length is too long to save.",
        path: ["skeinLength"],
      });
      return z.NEVER;
    }
    const cut = line.cutLengthInches;
    if (cut !== null) {
      if (cut > LARGEST_SAVED_NUMBER) {
        ctx.addIssue({
          code: "custom",
          message: "That cut is too long to save.",
          path: ["cutLengthInches"],
        });
        return z.NEVER;
      }
      // One cut's worth of thread, so the calculator itself says whether a cut leaves anything
      if (usableInchesPerSkein(Math.ceil(cut * 25.4), cut) === 0) {
        ctx.addIssue({
          code: "custom",
          message: "A cut that short leaves nothing to stitch with once the ends are lost.",
          path: ["cutLengthInches"],
        });
        return z.NEVER;
      }
      // Such a line would read Unknown exactly like one with no length, hiding the bad figure
      if (skeinLengthMm !== null && usableInchesPerSkein(skeinLengthMm, cut) === 0) {
        ctx.addIssue({
          code: "custom",
          message:
            "That length is shorter than one cut, so it would give no skeins. Check the length and the cut.",
          path: ["skeinLength"],
        });
        return z.NEVER;
      }
    }
    return { ...line, skeinLengthMm, cutLengthInches: cut };
  });

export type ThreadLineInput = z.input<typeof threadLineSchema>;
export type ThreadLineValidated = z.output<typeof threadLineSchema>;

/**
 * Why a brand's line names cannot stand together, or `null` when they can. Names are compared
 * trimmed and case aside; the database's own index sees exact text only.
 */
export function duplicateLineNameMessage(names: string[]): string | null {
  const seen = new Set<string>();
  for (const name of names) {
    const key = name.trim().toLocaleLowerCase();
    if (seen.has(key)) {
      return key === ""
        ? "Only one line can be left without a name."
        : `Two lines can't both be called "${name.trim()}".`;
    }
    seen.add(key);
  }
  return null;
}

export const supplyBrandSchema = z
  .object({
    name: z.string().trim().min(1, "Brand name is required").max(200, "Brand name too long"),
    website: optionalUrl(),
    supplyType: z.enum(SUPPLY_TYPES),
    /** Left out keeps the brand's lines as saved: only the brand form sends them. */
    lines: z.array(threadLineSchema).max(50, "A brand can have at most 50 lines.").optional(),
  })
  .superRefine((brand, ctx) => {
    if (!brand.lines) return;
    if (brand.supplyType !== "THREAD" && brand.lines.length > 0) {
      ctx.addIssue({ code: "custom", message: "Only a thread brand has lines.", path: ["lines"] });
      return;
    }
    const message = duplicateLineNameMessage(brand.lines.map((line) => line.name));
    if (message) ctx.addIssue({ code: "custom", message, path: ["lines"] });
  });

export type SupplyBrandInput = z.input<typeof supplyBrandSchema>;

export const threadSchema = z.object({
  brandId: z.string().min(1, "Brand is required"),
  /**
   * The brand's line the thread is filed on, needed only when the brand has several. Left out or
   * blank, a new thread takes the brand's only line and an edit keeps the thread's own.
   */
  lineId: optionalChoiceKeptWhenLeftOut(),
  colorCode: z
    .string()
    .trim()
    .min(1, "Color code is required")
    .max(SUPPLY_TEXT_LIMITS.code, tooLong("Color code", SUPPLY_TEXT_LIMITS.code)),
  colorName: z
    .string()
    .trim()
    .min(1, "Color name is required")
    .max(SUPPLY_TEXT_LIMITS.name, tooLong("Color name", SUPPLY_TEXT_LIMITS.name)),
  hexColor: publishedColor,
  colorFamily: optionalColorFamily,
  /**
   * The discontinued mark and its free-text substitute. Left out keeps what is saved: the
   * chart form's quick add sends neither, and a new thread then takes the column's own default.
   */
  discontinued: z.boolean().optional(),
  substituteNote: optionalTextKeptWhenLeftOut(
    SUPPLY_TEXT_LIMITS.substituteNote,
    tooLong("Substitute note", SUPPLY_TEXT_LIMITS.substituteNote),
  ),
});

export type ThreadInput = z.input<typeof threadSchema>;

export const beadSchema = z.object({
  brandId: z.string().min(1, "Brand is required"),
  productCode: z
    .string()
    .trim()
    .min(1, "Product code is required")
    .max(SUPPLY_TEXT_LIMITS.code, tooLong("Product code", SUPPLY_TEXT_LIMITS.code)),
  colorName: z
    .string()
    .trim()
    .min(1, "Color name is required")
    .max(SUPPLY_TEXT_LIMITS.name, tooLong("Color name", SUPPLY_TEXT_LIMITS.name)),
  hexColor: publishedColor,
  colorFamily: optionalColorFamily,
  /** The discontinued mark and its note, as on a thread: left out keeps what is saved. */
  discontinued: z.boolean().optional(),
  substituteNote: optionalTextKeptWhenLeftOut(
    SUPPLY_TEXT_LIMITS.substituteNote,
    tooLong("Substitute note", SUPPLY_TEXT_LIMITS.substituteNote),
  ),
});

export type BeadInput = z.input<typeof beadSchema>;

export const specialtyItemSchema = z.object({
  brandId: z.string().min(1, "Brand is required"),
  productCode: z
    .string()
    .trim()
    .min(1, "Product code is required")
    .max(SUPPLY_TEXT_LIMITS.code, tooLong("Product code", SUPPLY_TEXT_LIMITS.code)),
  colorName: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(SUPPLY_TEXT_LIMITS.name, tooLong("Color name", SUPPLY_TEXT_LIMITS.name)),
  description: z
    .string()
    .max(SUPPLY_TEXT_LIMITS.description, tooLong("Description", SUPPLY_TEXT_LIMITS.description))
    .default(""),
  hexColor: z.string().trim().regex(HEX_COLOR, "Must be a valid hex color (e.g., #FF5733)"),
});

export type SpecialtyItemInput = z.input<typeof specialtyItemSchema>;

/**
 * A thread's need is null when its line has no known length, strand structure or cut (THR-011)
 * — unknown, still to buy. Beads and specialty items always need a number.
 */
export const projectThreadSchema = z.object({
  projectId: z.string().min(1),
  threadId: z.string().min(1),
  stitchCount: wholeNumber("Stitch count").min(0).default(0),
  quantityRequired: wholeNumber("Need").min(1).nullable().default(1),
  quantityAcquired: wholeNumber("Have").min(0).default(0),
  isNeedOverridden: z.boolean().default(false),
});

export type ProjectThreadInput = z.input<typeof projectThreadSchema>;

export const projectBeadSchema = z.object({
  projectId: z.string().min(1),
  beadId: z.string().min(1),
  quantityRequired: wholeNumber("Need").min(1).default(1),
  quantityAcquired: wholeNumber("Have").min(0).default(0),
});

export type ProjectBeadInput = z.input<typeof projectBeadSchema>;

export const projectSpecialtySchema = z.object({
  projectId: z.string().min(1),
  specialtyItemId: z.string().min(1),
  quantityRequired: wholeNumber("Need").min(1).default(1),
  quantityAcquired: wholeNumber("Have").min(0).default(0),
});

export type ProjectSpecialtyInput = z.input<typeof projectSpecialtySchema>;

/**
 * Shared by the three junction types. Only a thread line has a stitch count or a typed mark, and
 * only a thread may send a null (unknown) need; `updateProjectSupplyQuantity` refuses the rest.
 */
export const updateQuantitySchema = z.object({
  quantityRequired: wholeNumber("Need").min(1).nullable().optional(),
  quantityAcquired: wholeNumber("Have").min(0).optional(),
  stitchCount: wholeNumber("Stitch count").min(0).optional(),
  isNeedOverridden: z.boolean().optional(),
});

export type UpdateQuantityInput = z.input<typeof updateQuantitySchema>;

export const updateProjectSettingsSchema = z.object({
  strandCount: z.number().int().min(1).max(6).optional(),
  overCount: z.union([z.literal(1), z.literal(2)]).optional(),
  wastePercent: z.number().int().min(0).max(50).optional(),
  plannedFabricCount: plannedFabricCount().optional(),
});

export type UpdateProjectSettingsInput = z.input<typeof updateProjectSettingsSchema>;

export const createAndAddThreadSchema = z.object({
  projectId: z.string().min(1),
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(SUPPLY_TEXT_LIMITS.name, tooLong("Color name", SUPPLY_TEXT_LIMITS.name)),
  colorCode: z
    .string()
    .trim()
    .max(SUPPLY_TEXT_LIMITS.quickAddCode, tooLong("Color code", SUPPLY_TEXT_LIMITS.quickAddCode))
    .optional()
    .default(""),
  hexColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional()
    .default(DEFAULT_SUPPLY_HEX),
  brandId: z.string().min(1, "Brand is required"),
  /** As on `threadSchema`: needed only when the brand has several lines. */
  lineId: optionalChoiceKeptWhenLeftOut(),
  colorFamily: requiredColorFamily,
});

export type CreateAndAddThreadInput = z.input<typeof createAndAddThreadSchema>;

export const createAndAddBeadSchema = z.object({
  projectId: z.string().min(1),
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(SUPPLY_TEXT_LIMITS.name, tooLong("Bead name", SUPPLY_TEXT_LIMITS.name)),
  code: z
    .string()
    .trim()
    .max(SUPPLY_TEXT_LIMITS.quickAddCode, tooLong("Product code", SUPPLY_TEXT_LIMITS.quickAddCode))
    .optional()
    .default(""),
  brandId: z.string().min(1, "Brand is required"),
  colorFamily: requiredColorFamily,
});

export type CreateAndAddBeadInput = z.input<typeof createAndAddBeadSchema>;

export const createAndAddSpecialtySchema = z.object({
  projectId: z.string().min(1),
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(SUPPLY_TEXT_LIMITS.name, tooLong("Product name", SUPPLY_TEXT_LIMITS.name)),
  code: z
    .string()
    .trim()
    .max(SUPPLY_TEXT_LIMITS.quickAddCode, tooLong("Product code", SUPPLY_TEXT_LIMITS.quickAddCode))
    .optional()
    .default(""),
  brandId: z.string().min(1, "Brand is required"),
});

export type CreateAndAddSpecialtyInput = z.input<typeof createAndAddSpecialtySchema>;
