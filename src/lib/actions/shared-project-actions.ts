"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { addTo, CannotShareError, startWith } from "@/lib/actions/shared-project-members";
import { getPresignedImageUrls } from "@/lib/actions/storage/upload-actions";
import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { firstValidationMessage } from "@/lib/utils/action-errors";
import { listCoverKey } from "@/lib/utils/cover-keys";
import { sharedProjectsPath, whyCannotShare } from "@/lib/utils/shared-projects";
import {
  addToSharedProjectsSchema,
  renameSharedProjectsSchema,
  sharedProjectsIdSchema,
  startSharedProjectsSchema,
  type AddToSharedProjectsInput,
  type RenameSharedProjectsInput,
  type StartSharedProjectsInput,
} from "@/lib/validations/shared-projects";
import type { ProjectToShare } from "@/types/shared-projects";

/** Every project's page says what it shares with, so each one that joined or was joined is stale. */
function refreshMembership(sharedProjectsId: string) {
  revalidatePath(sharedProjectsPath(sharedProjectsId));
  revalidatePath("/charts/[id]", "page");
  revalidateTag("stats", { expire: 0 });
}

function failure(action: string, error: unknown, message: string) {
  if (error instanceof z.ZodError) {
    return { success: false as const, error: firstValidationMessage(error) };
  }
  if (error instanceof CannotShareError) {
    return { success: false as const, error: error.message };
  }
  console.error(`${action} error:`, error);
  return { success: false as const, error: message };
}

/** Her projects by name, each with why it cannot join shared projects when it cannot. */
export async function getProjectsToShare() {
  const user = await requireAuth();

  try {
    const projects = await prisma.project.findMany({
      where: { userId: user.id },
      select: {
        id: true,
        status: true,
        group: { select: { name: true } },
        chart: {
          select: { name: true, isFormalKit: true, coverImageUrl: true, coverThumbnailUrl: true },
        },
      },
      orderBy: [{ chart: { name: "asc" } }, { id: "asc" }],
    });
    const imageUrls = await getPresignedImageUrls(projects.map(({ chart }) => listCoverKey(chart)));

    return {
      success: true as const,
      projects: projects.map(({ id, status, group, chart }): ProjectToShare => ({
        id,
        name: chart.name,
        status,
        coverUrl: imageUrls[listCoverKey(chart) ?? ""] ?? null,
        whyNot: whyCannotShare({
          isFormalKit: chart.isFormalKit,
          sharedIn: group?.name ?? null,
        }),
      })),
    };
  } catch (error) {
    return failure("getProjectsToShare", error, "Couldn't load your projects. Please try again.");
  }
}

/** Starts shared projects under a name she gives, with one project or more in them. */
export async function startSharedProjects(input: StartSharedProjectsInput) {
  const user = await requireAuth();

  try {
    const validated = startSharedProjectsSchema.parse(input);
    const sharedProjectsId = await prisma.$transaction((tx) => startWith(tx, user.id, validated));

    refreshMembership(sharedProjectsId);
    return { success: true as const, sharedProjectsId };
  } catch (error) {
    return failure("startSharedProjects", error, "Failed to share these projects");
  }
}

export async function addToSharedProjects(
  sharedProjectsId: string,
  input: AddToSharedProjectsInput,
) {
  const user = await requireAuth();

  try {
    const id = sharedProjectsIdSchema.parse(sharedProjectsId);
    const { projectIds } = addToSharedProjectsSchema.parse(input);
    await prisma.$transaction((tx) => addTo(tx, user.id, { sharedProjectsId: id, projectIds }));

    refreshMembership(id);
    return { success: true as const };
  } catch (error) {
    return failure("addToSharedProjects", error, "Failed to add these projects");
  }
}

export async function renameSharedProjects(
  sharedProjectsId: string,
  input: RenameSharedProjectsInput,
) {
  const user = await requireAuth();

  try {
    const id = sharedProjectsIdSchema.parse(sharedProjectsId);
    const { name } = renameSharedProjectsSchema.parse(input);
    const { count } = await prisma.projectGroup.updateMany({
      where: { id, userId: user.id },
      data: { name },
    });
    if (count === 0) return { success: false as const, error: "Shared projects not found" };

    revalidatePath(sharedProjectsPath(id));
    revalidatePath("/charts/[id]", "page");
    return { success: true as const };
  } catch (error) {
    return failure("renameSharedProjects", error, "Failed to save the name");
  }
}
