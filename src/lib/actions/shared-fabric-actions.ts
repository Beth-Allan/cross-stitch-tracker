"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { assertFabricCanBeShared, FabricLinkError } from "@/lib/actions/fabric-links";
import { CannotShareError, holdSharedProjects } from "@/lib/actions/shared-project-members";
import { reworkCalculatedNeeds } from "@/lib/actions/thread-need-rework";
import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { getPiecesFor } from "@/lib/queries/shared-projects";
import { firstValidationMessage } from "@/lib/utils/action-errors";
import { sharedProjectsPath } from "@/lib/utils/shared-projects";
import {
  sharedFabricSchema,
  sharedProjectsIdSchema,
  type SharedFabricInput,
} from "@/lib/validations/shared-projects";

const NOT_FOUND = "Shared projects not found";

function failure(action: string, error: unknown, message: string) {
  if (error instanceof z.ZodError) {
    return { success: false as const, error: firstValidationMessage(error) };
  }
  if (error instanceof CannotShareError || error instanceof FabricLinkError) {
    return { success: false as const, error: error.message };
  }
  console.error(`${action} error:`, error);
  return { success: false as const, error: message };
}

/** What the box that picks fabric for shared projects offers, and the brands a new piece can have. */
export async function getFabricForSharedProjects(sharedProjectsId: string) {
  const user = await requireAuth();

  try {
    const id = sharedProjectsIdSchema.parse(sharedProjectsId);
    const group = await prisma.projectGroup.findUnique({
      where: { id, userId: user.id },
      select: { id: true },
    });
    if (!group) return { success: false as const, error: NOT_FOUND };

    const [pieces, fabricBrands] = await Promise.all([
      getPiecesFor(user.id, id),
      prisma.fabricBrand.findMany({
        include: { _count: { select: { fabrics: true } } },
        orderBy: { name: "asc" },
      }),
    ]);
    return { success: true as const, pieces, fabricBrands };
  } catch (error) {
    return failure(
      "getFabricForSharedProjects",
      error,
      "Couldn't load your fabric. Please try again.",
    );
  }
}

/**
 * Puts shared projects on a piece of fabric, each in place of any piece it was on, and takes others
 * off the piece her box opened on. A project in neither list keeps what it has.
 */
export async function saveSharedFabric(sharedProjectsId: string, input: SharedFabricInput) {
  const user = await requireAuth();

  try {
    const id = sharedProjectsIdSchema.parse(sharedProjectsId);
    const { fabricId, putOn, takeOff } = sharedFabricSchema.parse(input);
    const named = [...new Set([...putOn, ...(takeOff?.projectIds ?? [])])];

    await prisma.$transaction(async (tx) => {
      // Safe as raw SQL: every id is a bound parameter, and only her own projects are held
      await tx.$queryRaw`
        SELECT "id" FROM "Project"
        WHERE "id" = ANY(${named}) AND "userId" = ${user.id} ORDER BY "id" FOR NO KEY UPDATE`;
      if (!(await holdSharedProjects(tx, user.id, id))) throw new CannotShareError(NOT_FOUND);
      // Read once they are held: one may have left, or changed piece, a moment before
      const projects = await tx.project.findMany({
        where: { id: { in: named }, userId: user.id, groupId: id },
        select: { id: true, fabricId: true },
      });
      if (projects.length !== named.length) throw new CannotShareError("Project not found");
      await assertFabricCanBeShared(tx, fabricId, user.id, id);

      for (const project of projects) {
        const goesTo = putOn.includes(project.id)
          ? fabricId
          : project.fabricId === takeOff?.fabricId
            ? null
            : project.fabricId;
        if (goesTo === project.fabricId) continue;
        await tx.project.update({
          where: { id: project.id },
          data: { fabricId: goesTo },
          select: { id: true },
        });
        await reworkCalculatedNeeds(tx, project.id);
      }
    });

    revalidatePath(sharedProjectsPath(id));
    revalidatePath("/charts/[id]", "page");
    revalidatePath("/charts");
    revalidatePath("/fabric");
    revalidatePath("/fabric/[id]", "page");
    revalidatePath("/shopping");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const };
  } catch (error) {
    return failure("saveSharedFabric", error, "Failed to save the fabric");
  }
}
