"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { firstValidationMessage, isNoMatchingRowError } from "@/lib/utils/action-errors";
import {
  addPartsSchema,
  partIdSchema,
  partSchema,
  type AddPartsInput,
  type PartInput,
} from "@/lib/validations/part";

const PROJECT_NOT_FOUND = "Project not found";
const PART_NOT_FOUND = "Part not found";

type NewPart = z.output<typeof partSchema> | { name: string };

function refreshProject(chartId: string) {
  revalidatePath(`/charts/${chartId}`);
  revalidateTag("stats", { expire: 0 });
}

function failure(action: string, error: unknown, message: string) {
  if (error instanceof z.ZodError) {
    return { success: false as const, error: firstValidationMessage(error) };
  }
  if (isNoMatchingRowError(error)) return { success: false as const, error: PART_NOT_FOUND };
  console.error(`${action} error:`, error);
  return { success: false as const, error: message };
}

/** Her project's chart, or null when the project is missing or someone else's. */
async function findOwnProject(userId: string, projectId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { userId: true, chartId: true },
  });
  return project?.userId === userId ? project : null;
}

/** The project a part belongs to, or null unless the project is hers and the part is that project's. */
async function findOwnPartsProject(userId: string, projectId: string, partId: string) {
  const part = await prisma.projectPart.findUnique({
    where: { id: partId },
    select: { projectId: true, project: { select: { userId: true, chartId: true } } },
  });
  return part?.projectId === projectId && part.project.userId === userId ? part.project : null;
}

async function appendParts(projectId: string, parts: NewPart[]) {
  await prisma.$transaction(async (tx) => {
    const { _max } = await tx.projectPart.aggregate({
      where: { projectId },
      _max: { sortOrder: true },
    });
    const first = (_max.sortOrder ?? -1) + 1;
    await tx.projectPart.createMany({
      data: parts.map((part, index) => ({ projectId, ...part, sortOrder: first + index })),
    });
  });
}

/** Adds several parts by name, after any already there. */
export async function addParts(projectId: string, input: AddPartsInput) {
  const user = await requireAuth();

  try {
    const id = partIdSchema.parse(projectId);
    const { names } = addPartsSchema.parse(input);

    const project = await findOwnProject(user.id, id);
    if (!project) return { success: false as const, error: PROJECT_NOT_FOUND };

    await appendParts(
      id,
      names.map((name) => ({ name })),
    );

    refreshProject(project.chartId);
    return { success: true as const };
  } catch (error) {
    return failure("addParts", error, "Failed to add parts");
  }
}

/** Adds one part, with its size when she has it, after any already there. */
export async function addPart(projectId: string, input: PartInput) {
  const user = await requireAuth();

  try {
    const id = partIdSchema.parse(projectId);
    const part = partSchema.parse(input);

    const project = await findOwnProject(user.id, id);
    if (!project) return { success: false as const, error: PROJECT_NOT_FOUND };

    await appendParts(id, [part]);

    refreshProject(project.chartId);
    return { success: true as const };
  } catch (error) {
    return failure("addPart", error, "Failed to add part");
  }
}

export async function updatePart(projectId: string, partId: string, input: PartInput) {
  const user = await requireAuth();

  try {
    const where = { id: partIdSchema.parse(partId), projectId: partIdSchema.parse(projectId) };
    const part = partSchema.parse(input);

    const project = await findOwnPartsProject(user.id, where.projectId, where.id);
    if (!project) return { success: false as const, error: PART_NOT_FOUND };

    await prisma.projectPart.update({ where, data: part });

    refreshProject(project.chartId);
    return { success: true as const };
  } catch (error) {
    return failure("updatePart", error, "Failed to save part");
  }
}

/** Removes a part. The database keeps its sessions and its file, and drops its splits and ticks. */
export async function removePart(projectId: string, partId: string) {
  const user = await requireAuth();

  try {
    const where = { id: partIdSchema.parse(partId), projectId: partIdSchema.parse(projectId) };

    const project = await findOwnPartsProject(user.id, where.projectId, where.id);
    if (!project) return { success: false as const, error: PART_NOT_FOUND };

    await prisma.projectPart.delete({ where });

    refreshProject(project.chartId);
    return { success: true as const };
  } catch (error) {
    return failure("removePart", error, "Failed to remove part");
  }
}
