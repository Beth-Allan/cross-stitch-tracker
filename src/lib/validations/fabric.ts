import { z } from "zod";
import { optionalChoiceKeptWhenLeftOut, optionalUrl, wholeNumber } from "@/lib/validations/fields";
import {
  FABRIC_COLOR_FAMILIES,
  FABRIC_COLOR_TYPES,
  FABRIC_COUNTS,
  FABRIC_TYPES,
} from "@/types/fabric";

/** A project's own count: only the counts the app offers anywhere (FAB-008). */
export const plannedFabricCount = () =>
  z.number().refine((count) => (FABRIC_COUNTS as readonly number[]).includes(count), {
    message: "Choose one of the fabric counts listed.",
  });

export const fabricBrandSchema = z.object({
  name: z.string().trim().min(1, "Brand name is required").max(200, "Brand name too long"),
  website: optionalUrl(),
});

export type FabricBrandInput = z.input<typeof fabricBrandSchema>;

export const fabricSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(200, "Name too long"),
  brandId: z.string().min(1, "Brand is required"),
  count: wholeNumber("Count").min(1, "Count is required"),
  type: z.enum(FABRIC_TYPES),
  colorFamily: z.enum(FABRIC_COLOR_FAMILIES),
  colorType: z.enum(FABRIC_COLOR_TYPES),
  shortestEdgeInches: z.number().min(0).default(0),
  longestEdgeInches: z.number().min(0).default(0),
  needToBuy: z.boolean().default(false),
  linkedProjectId: optionalChoiceKeptWhenLeftOut(),
});

export type FabricInput = z.input<typeof fabricSchema>;
