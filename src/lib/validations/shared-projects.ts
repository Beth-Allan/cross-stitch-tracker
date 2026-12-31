import { z } from "zod";
import { tooLong } from "@/lib/validations/fields";

/** The text limit, exported so the name box stops at the same length its schema does. */
export const MAX_SHARED_NAME_LENGTH = 200;

/** A bound on one request, far past the projects she has */
const MAX_PROJECTS_PER_SHARE = 2_000;

export const sharedProjectsIdSchema = z.string().trim().min(1).max(64);

const name = z
  .string()
  .trim()
  .min(1, "Give them a name")
  .max(MAX_SHARED_NAME_LENGTH, tooLong("Name", MAX_SHARED_NAME_LENGTH));

/** In the order they join. */
const projectIds = z
  .array(z.string().trim().min(1).max(64))
  .min(1, "Pick at least one project")
  .max(MAX_PROJECTS_PER_SHARE, "That is too many projects to share at once")
  .transform((ids) => [...new Set(ids)]);

export const startSharedProjectsSchema = z.object({ name, projectIds });
export const addToSharedProjectsSchema = z.object({ projectIds });
export const renameSharedProjectsSchema = z.object({ name });

export type StartSharedProjectsInput = z.input<typeof startSharedProjectsSchema>;
export type AddToSharedProjectsInput = z.input<typeof addToSharedProjectsSchema>;
export type RenameSharedProjectsInput = z.input<typeof renameSharedProjectsSchema>;
