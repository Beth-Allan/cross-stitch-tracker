"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { CannotShareError } from "@/lib/actions/shared-project-members";
import { saveHaveForAll, saveNeedForAll } from "@/lib/actions/shared-supplies";
import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { firstValidationMessage } from "@/lib/utils/action-errors";
import { sharedProjectsPath } from "@/lib/utils/shared-projects";
import {
  sharedHaveSchema,
  sharedNeedSchema,
  sharedProjectsIdSchema,
  sharedSupplySchema,
  type SharedHaveInput,
  type SharedNeedInput,
  type SharedSupplyInput,
} from "@/lib/validations/shared-projects";

function refreshSupplies(sharedProjectsId: string) {
  revalidatePath(sharedProjectsPath(sharedProjectsId));
  revalidatePath("/charts");
  revalidatePath("/shopping");
  revalidateTag("stats", { expire: 0 });
}

function failure(action: string, error: unknown) {
  if (error instanceof z.ZodError) {
    return { success: false as const, error: firstValidationMessage(error) };
  }
  if (error instanceof CannotShareError) {
    return { success: false as const, error: error.message };
  }
  console.error(`${action} error:`, error);
  return { success: false as const, error: "Couldn't update value. Try again." };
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

/** Saves a need of hers for every project that shares, which then wins over the worked-out one. */
export async function saveSharedNeed(sharedProjectsId: string, input: SharedNeedInput) {
  const user = await requireAuth();

  try {
    const id = sharedProjectsIdSchema.parse(sharedProjectsId);
    const validated = sharedNeedSchema.parse(input);
    await prisma.$transaction((tx) => saveNeedForAll(tx, user.id, id, validated));

    refreshSupplies(id);
    return { success: true as const };
  } catch (error) {
    return failure("saveSharedNeed", error);
  }
}

/** Drops the need she typed, so the worked-out one counts again. */
export async function backToWorkedOut(sharedProjectsId: string, input: SharedSupplyInput) {
  const user = await requireAuth();

  try {
    const id = sharedProjectsIdSchema.parse(sharedProjectsId);
    const supply = sharedSupplySchema.parse(input);
    await prisma.$transaction((tx) => saveNeedForAll(tx, user.id, id, { ...supply, need: null }));

    refreshSupplies(id);
    return { success: true as const };
  } catch (error) {
    return failure("backToWorkedOut", error);
  }
}
