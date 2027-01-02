"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { CannotShareError } from "@/lib/actions/shared-project-members";
import {
  addForAll,
  chooseForOne,
  ON_THE_LIST_ALREADY,
  removeForAll,
  saveHaveForAll,
  saveNeedForAll,
} from "@/lib/actions/shared-supplies";
import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { firstValidationMessage, isDuplicateKeyError } from "@/lib/utils/action-errors";
import { sharedProjectsPath } from "@/lib/utils/shared-projects";
import {
  chooseSuppliesSchema,
  sharedHaveSchema,
  sharedNeedSchema,
  sharedProjectsIdSchema,
  sharedSupplySchema,
  typedSupplySchema,
  type ChooseSuppliesInput,
  type SharedHaveInput,
  type SharedNeedInput,
  type SharedSupplyInput,
  type TypedSupplyInput,
} from "@/lib/validations/shared-projects";

function refreshSupplies(sharedProjectsId: string) {
  revalidatePath(sharedProjectsPath(sharedProjectsId));
  revalidatePath("/charts");
  revalidatePath("/shopping");
  revalidateTag("stats", { expire: 0 });
}

function failure(action: string, error: unknown, message = "Couldn't update value. Try again.") {
  if (error instanceof z.ZodError) {
    return { success: false as const, error: firstValidationMessage(error) };
  }
  if (error instanceof CannotShareError) {
    return { success: false as const, error: error.message };
  }
  console.error(`${action} error:`, error);
  return { success: false as const, error: message };
}

/** Adds a supply once for every project that shares, in use on each. */
export async function addSharedSupply(sharedProjectsId: string, input: SharedSupplyInput) {
  const user = await requireAuth();

  try {
    const id = sharedProjectsIdSchema.parse(sharedProjectsId);
    const supply = sharedSupplySchema.parse(input);
    await prisma.$transaction((tx) => addForAll(tx, user.id, id, supply));

    refreshSupplies(id);
    return { success: true as const };
  } catch (error) {
    // Added on one project's own tab in the moment between the look and the write
    if (isDuplicateKeyError(error)) {
      return { success: false as const, error: ON_THE_LIST_ALREADY };
    }
    return failure("addSharedSupply", error, "Couldn't add supply. Try again.");
  }
}

/** Ticks or unticks supplies on the shared list for one of the projects, all in one write. */
export async function chooseSharedSupplies(sharedProjectsId: string, input: ChooseSuppliesInput) {
  const user = await requireAuth();

  try {
    const id = sharedProjectsIdSchema.parse(sharedProjectsId);
    const choice = chooseSuppliesSchema.parse(input);
    await prisma.$transaction((tx) => chooseForOne(tx, user.id, id, choice));

    refreshSupplies(id);
    return { success: true as const };
  } catch (error) {
    return failure("chooseSharedSupplies", error, "Couldn't save that. Try again.");
  }
}

/** Takes a supply off the shared list, and so off every project in it. */
export async function removeSharedSupply(sharedProjectsId: string, input: SharedSupplyInput) {
  const user = await requireAuth();

  try {
    const id = sharedProjectsIdSchema.parse(sharedProjectsId);
    const supply = sharedSupplySchema.parse(input);
    await prisma.$transaction((tx) => removeForAll(tx, user.id, id, supply));

    refreshSupplies(id);
    return { success: true as const };
  } catch (error) {
    return failure("removeSharedSupply", error, "Couldn't remove supply. Try again.");
  }
}

/** Saves what she has of a shared supply, and answers with the figure it was held to. */
export async function saveSharedHave(sharedProjectsId: string, input: SharedHaveInput) {
  const user = await requireAuth();

  try {
    const id = sharedProjectsIdSchema.parse(sharedProjectsId);
    const validated = sharedHaveSchema.parse(input);
    const have = await prisma.$transaction((tx) => saveHaveForAll(tx, user.id, id, validated));

    refreshSupplies(id);
    return { success: true as const, have };
  } catch (error) {
    return failure("saveSharedHave", error);
  }
}

/**
 * Saves a need of hers for every project that shares, which then wins over the worked-out one, and
 * answers with the need that counts: more, where the worked-out one has risen since her page was read.
 */
export async function saveSharedNeed(sharedProjectsId: string, input: SharedNeedInput) {
  const user = await requireAuth();

  try {
    const id = sharedProjectsIdSchema.parse(sharedProjectsId);
    const validated = sharedNeedSchema.parse(input);
    const need = await prisma.$transaction((tx) =>
      saveNeedForAll(tx, user.id, id, validated, validated),
    );

    refreshSupplies(id);
    return { success: true as const, need: need ?? validated.need };
  } catch (error) {
    return failure("saveSharedNeed", error);
  }
}

/** Drops the need she typed, so the worked-out one counts again. */
export async function backToWorkedOut(sharedProjectsId: string, input: TypedSupplyInput) {
  const user = await requireAuth();

  try {
    const id = sharedProjectsIdSchema.parse(sharedProjectsId);
    const supply = typedSupplySchema.parse(input);
    await prisma.$transaction((tx) => saveNeedForAll(tx, user.id, id, supply, null));

    refreshSupplies(id);
    return { success: true as const };
  } catch (error) {
    return failure("backToWorkedOut", error);
  }
}
