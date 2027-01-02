import { z } from "zod";
import { tooLong, wholeNumber } from "@/lib/validations/fields";

/** The text limit, exported so the name box stops at the same length its schema does. */
export const MAX_SHARED_NAME_LENGTH = 200;

export const NAME_THEM = "Give them a name";

/** A bound on one request, far past the projects she has */
const MAX_PROJECTS_PER_SHARE = 2_000;

export const sharedProjectsIdSchema = z.string().trim().min(1).max(64);
export const projectIdSchema = z.string().trim().min(1).max(64);

const name = z
  .string()
  .trim()
  .min(1, NAME_THEM)
  .max(MAX_SHARED_NAME_LENGTH, tooLong("Name", MAX_SHARED_NAME_LENGTH));

/** In the order they join. */
const projectIds = z
  .array(projectIdSchema)
  .min(1, "Pick at least one project")
  .max(MAX_PROJECTS_PER_SHARE, "That is too many projects to share at once")
  .transform((ids) => [...new Set(ids)]);

export const startSharedProjectsSchema = z.object({ name, projectIds });
export const addToSharedProjectsSchema = z.object({ projectIds });
export const renameSharedProjectsSchema = z.object({ name });

/** A supply on the shared list. */
export const sharedSupplySchema = z.object({
  kind: z.enum(["thread", "bead", "specialty"]),
  supplyId: z.string().trim().min(1).max(64),
});

/** A supply, and the project whose own tab she is on, which must still share: absent on a shared page */
export const typedSupplySchema = sharedSupplySchema.extend({
  projectId: projectIdSchema.optional(),
});
export const sharedHaveSchema = typedSupplySchema.extend({
  have: wholeNumber("Have").min(0, "Have can't be below zero."),
});
export const sharedNeedSchema = typedSupplySchema.extend({
  need: wholeNumber("Need").min(1, "Need must be at least 1"),
  /** The worked-out need her screen showed as she typed: null when it was unknown */
  against: wholeNumber("Need").min(0).nullable(),
});

/** A bound on one request, far past the colours one shared list has */
const MAX_SUPPLIES_PER_CHOICE = 5_000;

/** The supplies on the shared list that one project now uses, or no longer does. */
export const chooseSuppliesSchema = z.object({
  projectId: projectIdSchema,
  supplies: z
    .array(sharedSupplySchema)
    .min(1, "Pick at least one colour")
    .max(MAX_SUPPLIES_PER_CHOICE, "That is too many colours to change at once"),
  isUsed: z.boolean(),
});

const someProjectIds = z
  .array(projectIdSchema)
  .max(MAX_PROJECTS_PER_SHARE, "That is too many projects to change at once")
  .default([]);

const PICK_A_PIECE = "Pick a piece of fabric";
const pieceId = z.string({ error: PICK_A_PIECE }).trim().min(1, PICK_A_PIECE).max(64, PICK_A_PIECE);

/** Which shared projects go on a piece of fabric, and which come off the one her box opened on. */
export const sharedFabricSchema = z
  .object({
    fabricId: pieceId,
    putOn: someProjectIds,
    takeOff: z.object({ fabricId: pieceId, projectIds: someProjectIds }).optional(),
  })
  .refine(({ putOn, takeOff }) => putOn.length + (takeOff?.projectIds.length ?? 0) > 0, {
    message: "Pick at least one project",
  });

/** What a new chart shares supplies with, or null on its own. */
export const sharesWithSchema = z
  .discriminatedUnion("kind", [
    z.object({ kind: z.literal("new"), name }),
    z.object({ kind: z.literal("existing"), id: sharedProjectsIdSchema }),
  ])
  .nullable()
  .default(null);

export type SharesWith = Exclude<z.input<typeof sharesWithSchema>, undefined>;
export type StartSharedProjectsInput = z.input<typeof startSharedProjectsSchema>;
export type AddToSharedProjectsInput = z.input<typeof addToSharedProjectsSchema>;
export type RenameSharedProjectsInput = z.input<typeof renameSharedProjectsSchema>;
export type SharedSupplyInput = z.input<typeof sharedSupplySchema>;
export type TypedSupplyInput = z.input<typeof typedSupplySchema>;
export type ChooseSuppliesInput = z.input<typeof chooseSuppliesSchema>;
export type SharedFabricInput = z.input<typeof sharedFabricSchema>;
export type SharedHaveInput = z.input<typeof sharedHaveSchema>;
export type SharedNeedInput = z.input<typeof sharedNeedSchema>;
