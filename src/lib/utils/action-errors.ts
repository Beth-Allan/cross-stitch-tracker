import type { z } from "zod";

/**
 * The error arms the write actions share, in one place.
 *
 * The first two used to be copied per action: the Zod arm reached into
 * `error.errors[0].message` at each site, and the duplicate-key check was
 * hand-written in five files while a private helper of the same shape already
 * sat in `supply-actions.ts`. Copies are how one of them ends up subtly
 * different from the rest.
 */

/**
 * The message a form should show for a rejected payload — the first issue's,
 * because that is the field the user is looking at.
 */
export function firstValidationMessage(error: z.ZodError): string {
  return error.issues[0].message;
}

/**
 * Structural rather than an `instanceof` check: the code travels on the error
 * object, and the generated client's error classes are not worth importing into
 * every action for one string comparison.
 */
function hasErrorCode(error: unknown, code: string): boolean {
  return (
    error !== null &&
    typeof error === "object" &&
    "code" in error &&
    (error as { code: unknown }).code === code
  );
}

/** Prisma's unique-constraint violation. */
export function isDuplicateKeyError(error: unknown): boolean {
  return hasErrorCode(error, "P2002");
}

/**
 * Prisma's answer when an `update` finds no row matching its `where`: the row is gone, or, when
 * the `where` names more than the id, it no longer holds what the write was conditional on.
 */
export function isNoMatchingRowError(error: unknown): boolean {
  return hasErrorCode(error, "P2025");
}

/**
 * Why a fabric cannot join a project: it is on another one. Shared by every write that links
 * a fabric, so a refusal reads the same whichever page made it.
 */
export const FABRIC_ALREADY_LINKED = "Fabric is already assigned to another project";

/** Why an old fabric form cannot move a piece: several projects have come to be on it since. */
export const FABRIC_ON_SEVERAL =
  "This fabric is on several projects now. Reload the page to see them.";

/** Why the fabric form cannot put a piece on a project: the project already has one. */
export const PROJECT_HAS_FABRIC =
  "This project already has fabric linked. Edit the existing fabric instead.";

/**
 * Why a colour's code or brand cannot change: its maker's list owns them. Shared by the
 * thread and bead edits so the two read alike.
 */
export const CATALOGUE_CODE_LOCKED =
  "This colour's code and brand come from its maker's list, so they can't be changed here";

/** Why a listed colour cannot move to another of its brand's lines: the list files it on its own. */
export const CATALOGUE_LINE_LOCKED =
  "This colour's line comes from its maker's list, so it can't be changed here";

/** Why a brand cannot be deleted: the database refuses while supplies still sit under it. */
export function brandStillHoldsSupplies(itemCount: number): string {
  const items = itemCount === 1 ? "1 supply item" : `${itemCount} supply items`;
  return `This brand still has ${items}, so it can't be deleted. Delete them first.`;
}
