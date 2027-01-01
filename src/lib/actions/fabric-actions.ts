"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { requireAuth } from "@/lib/auth-guard";
import {
  FabricLinkError,
  holdFabric,
  isAnotherUsers,
  linkUnlessProjectHasFabric,
} from "@/lib/actions/fabric-links";
import { holdProject } from "@/lib/actions/project-progress";
import { reworkCalculatedNeeds } from "@/lib/actions/thread-need-rework";
import { prisma } from "@/lib/db";
import { firstValidationMessage, isDuplicateKeyError } from "@/lib/utils/action-errors";
import { fabricBrandSchema, fabricSchema } from "@/lib/validations/fabric";
import type { FabricBrandInput, FabricInput } from "@/lib/validations/fabric";

export async function createFabricBrand(formData: FabricBrandInput) {
  await requireAuth();

  try {
    const validated = fabricBrandSchema.parse(formData);
    const brand = await prisma.fabricBrand.create({ data: validated });
    revalidatePath("/fabric");
    return { success: true as const, brand };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    if (isDuplicateKeyError(error)) {
      return { success: false as const, error: "A brand with that name already exists." };
    }
    console.error("createFabricBrand error:", error);
    return { success: false as const, error: "Failed to create brand" };
  }
}

export async function updateFabricBrand(id: string, formData: FabricBrandInput) {
  await requireAuth();

  try {
    const validated = fabricBrandSchema.parse(formData);
    const brand = await prisma.fabricBrand.update({
      where: { id },
      data: validated,
    });
    revalidatePath("/fabric");
    return { success: true as const, brand };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    if (isDuplicateKeyError(error)) {
      return { success: false as const, error: "A brand with that name already exists." };
    }
    console.error("updateFabricBrand error:", error);
    return { success: false as const, error: "Failed to update brand" };
  }
}

export async function deleteFabricBrand(id: string) {
  await requireAuth();

  try {
    await prisma.fabricBrand.delete({ where: { id } });
    revalidatePath("/fabric");
    return { success: true as const };
  } catch (error) {
    console.error("deleteFabricBrand error:", error);
    return { success: false as const, error: "Failed to delete brand" };
  }
}

export async function getFabricBrands() {
  await requireAuth();

  return await prisma.fabricBrand.findMany({
    include: { _count: { select: { fabrics: true } } },
    orderBy: { name: "asc" },
  });
}

// Fabric has no direct userId — ownership is inferred through the projects on it (`linkedProjects`).
// A piece no project is on is accessible to all authenticated users.
// Mutations verify ownership of both the projects already on the piece and the one it is put on.
// Note: chart-actions.ts and pattern-dive-actions.ts also put projects on fabric, with their own checks.

/** A piece as its screens read it: with the one project it is on, or none. */
function withLinkedProject<Piece extends { linkedProjects: { id: string }[] }>({
  linkedProjects,
  ...fabric
}: Piece) {
  const linkedProject: Piece["linkedProjects"][number] | null = linkedProjects[0] ?? null;
  return { ...fabric, linkedProject, linkedProjectId: linkedProject?.id ?? null };
}

export async function createFabric(formData: FabricInput) {
  const user = await requireAuth();

  try {
    const validated = fabricSchema.parse(formData);
    const { linkedProjectId, ...piece } = validated;

    let linkedChartId: string | null = null;
    if (linkedProjectId) {
      const project = await prisma.project.findUnique({
        where: { id: linkedProjectId },
        select: { userId: true, chartId: true },
      });
      if (!project || project.userId !== user.id) {
        return { success: false as const, error: "Project not found" };
      }
      linkedChartId = project.chartId;
    }

    const fabric = await prisma.$transaction(async (tx) => {
      const created = await tx.fabric.create({ data: piece });
      if (linkedProjectId) {
        await linkUnlessProjectHasFabric(tx, created.id, linkedProjectId);
        await reworkCalculatedNeeds(tx, linkedProjectId);
      }
      return created;
    });
    revalidatePath("/fabric");
    if (linkedChartId) {
      revalidatePath("/charts");
      revalidatePath(`/charts/${linkedChartId}`);
      revalidateTag("stats", { expire: 0 });
    }
    revalidatePath("/shopping");
    return { success: true as const, fabric };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    if (error instanceof FabricLinkError) {
      return { success: false as const, error: error.message };
    }
    console.error("createFabric error:", error);
    return { success: false as const, error: "Failed to create fabric" };
  }
}

export async function updateFabric(id: string, formData: FabricInput) {
  const user = await requireAuth();

  try {
    const existing = await prisma.fabric.findUnique({
      where: { id },
      select: {
        count: true,
        linkedProjects: { select: { id: true, userId: true, chartId: true } },
      },
    });
    const wasOn = existing?.linkedProjects ?? [];
    if (isAnotherUsers(wasOn, user.id)) {
      return { success: false as const, error: "Fabric not found" };
    }

    const { linkedProjectId, ...piece } = fabricSchema.parse(formData);

    let incomingChartId: string | null = null;
    if (linkedProjectId) {
      const project = await prisma.project.findUnique({
        where: { id: linkedProjectId },
        select: { userId: true, chartId: true },
      });
      if (!project || project.userId !== user.id) {
        return { success: false as const, error: "Project not found" };
      }
      incomingChartId = project.chartId;
    }

    // A project this fabric leaves goes back to the default count, so it is reworked too
    const before = wasOn.map((project) => project.id);
    const after = linkedProjectId ? [linkedProjectId] : [];
    const projectIds = [...new Set([...before, ...after])].sort();
    const needsCanMove =
      existing?.count !== piece.count ||
      projectIds.some((projectId) => before.includes(projectId) !== after.includes(projectId));
    const projectsToRework = needsCanMove ? projectIds : [];

    const fabric = await prisma.$transaction(async (tx) => {
      for (const projectId of projectIds) await holdProject(tx, projectId);
      await holdFabric(tx, id);
      await tx.project.updateMany({
        where: { fabricId: id, userId: user.id, id: { notIn: after } },
        data: { fabricId: null },
      });
      if (linkedProjectId) await linkUnlessProjectHasFabric(tx, id, linkedProjectId);
      const updated = await tx.fabric.update({
        where: { id },
        data: piece,
      });
      for (const projectId of projectsToRework) {
        await reworkCalculatedNeeds(tx, projectId);
      }
      return updated;
    });
    revalidatePath("/fabric");
    revalidatePath(`/fabric/${id}`);
    for (const chartId of new Set([...wasOn.map((project) => project.chartId), incomingChartId])) {
      if (chartId) revalidatePath(`/charts/${chartId}`);
    }
    if (projectsToRework.length > 0) {
      revalidatePath("/charts");
      revalidateTag("stats", { expire: 0 });
    }
    revalidatePath("/shopping");
    return { success: true as const, fabric };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    if (error instanceof FabricLinkError) {
      return { success: false as const, error: error.message };
    }
    console.error("updateFabric error:", error);
    return { success: false as const, error: "Failed to update fabric" };
  }
}

export async function deleteFabric(id: string) {
  const user = await requireAuth();

  try {
    const existing = await prisma.fabric.findUnique({
      where: { id },
      select: { linkedProjects: { select: { id: true, userId: true, chartId: true } } },
    });
    const wasOn = existing?.linkedProjects ?? [];
    if (isAnotherUsers(wasOn, user.id)) {
      return { success: false as const, error: "Fabric not found" };
    }

    await prisma.$transaction(async (tx) => {
      for (const project of wasOn) await holdProject(tx, project.id);
      await tx.fabric.delete({ where: { id } });
      for (const project of wasOn) await reworkCalculatedNeeds(tx, project.id);
    });
    revalidatePath("/fabric");
    if (wasOn.length > 0) {
      revalidatePath("/charts");
      for (const project of wasOn) revalidatePath(`/charts/${project.chartId}`);
      revalidateTag("stats", { expire: 0 });
    }
    revalidatePath("/shopping");
    return { success: true as const };
  } catch (error) {
    console.error("deleteFabric error:", error);
    return { success: false as const, error: "Failed to delete fabric" };
  }
}

export async function getFabric(id: string) {
  const user = await requireAuth();

  const fabric = await prisma.fabric.findUnique({
    where: { id },
    include: {
      brand: true,
      linkedProjects: {
        include: {
          chart: { select: { id: true, name: true, stitchesWide: true, stitchesHigh: true } },
        },
      },
    },
  });

  if (!fabric || isAnotherUsers(fabric.linkedProjects, user.id)) {
    return null;
  }

  return withLinkedProject(fabric);
}

export async function getUnassignedFabrics(currentProjectId?: string) {
  const user = await requireAuth();

  return await prisma.fabric.findMany({
    where: {
      OR: [
        { linkedProjects: { none: {} } },
        ...(currentProjectId ? [{ linkedProjects: { some: { id: currentProjectId } } }] : []),
      ],
      NOT: {
        linkedProjects: { some: { userId: { not: user.id } } },
      },
    },
    include: { brand: true },
    orderBy: { name: "asc" },
  });
}

export async function getFabrics() {
  const user = await requireAuth();

  const fabrics = await prisma.fabric.findMany({
    // Hers and the spare ones: no project of anyone else's is on them
    where: { linkedProjects: { every: { userId: user.id } } },
    include: {
      brand: true,
      linkedProjects: { include: { chart: { select: { name: true } } } },
    },
    orderBy: { name: "asc" },
  });
  return fabrics.map(withLinkedProject);
}
