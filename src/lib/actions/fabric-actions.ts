"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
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
import {
  FABRIC_ON_SEVERAL,
  firstValidationMessage,
  isDuplicateKeyError,
} from "@/lib/utils/action-errors";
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

/** The projects on a piece: shared ones in the order they joined, then the rest. */
const ON_A_PIECE = {
  orderBy: [{ groupJoinedAt: { sort: "asc", nulls: "last" } }, { id: "asc" }],
  include: { group: { select: { id: true, name: true } } },
} as const satisfies Prisma.Fabric$linkedProjectsArgs;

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

    const before = wasOn.map((project) => project.id);
    const isOnSeveral = before.length > 1;
    // The form leaves the project out for a piece on several: one sent was picked before it was shared
    if (isOnSeveral && linkedProjectId !== undefined && !before.includes(linkedProjectId ?? "")) {
      return { success: false as const, error: FABRIC_ON_SEVERAL };
    }

    const keepsLinks = isOnSeveral || linkedProjectId === undefined;
    const after = keepsLinks ? before : linkedProjectId ? [linkedProjectId] : [];
    // A project this fabric leaves goes back to the default count, so it is reworked too
    const projectIds = [...new Set([...before, ...after])].sort();
    const needsCanMove =
      existing?.count !== piece.count ||
      projectIds.some((projectId) => before.includes(projectId) !== after.includes(projectId));
    const projectsToRework = needsCanMove ? projectIds : [];

    const fabric = await prisma.$transaction(async (tx) => {
      for (const projectId of projectIds) await holdProject(tx, projectId);
      await holdFabric(tx, id);
      if (!keepsLinks) {
        await tx.project.updateMany({
          where: { fabricId: id, userId: user.id, id: { notIn: after } },
          data: { fabricId: null },
        });
        if (linkedProjectId) await linkUnlessProjectHasFabric(tx, id, linkedProjectId);
      }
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
      const projectIds = wasOn.map((project) => project.id).sort();
      for (const projectId of projectIds) await holdProject(tx, projectId);
      await tx.fabric.delete({ where: { id } });
      for (const projectId of projectIds) await reworkCalculatedNeeds(tx, projectId);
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
        ...ON_A_PIECE,
        include: {
          ...ON_A_PIECE.include,
          chart: { select: { id: true, name: true, stitchesWide: true, stitchesHigh: true } },
        },
      },
    },
  });

  if (!fabric || isAnotherUsers(fabric.linkedProjects, user.id)) {
    return null;
  }

  return fabric;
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

  return prisma.fabric.findMany({
    // Hers and the spare ones: no project of anyone else's is on them
    where: { linkedProjects: { every: { userId: user.id } } },
    include: {
      brand: true,
      linkedProjects: {
        ...ON_A_PIECE,
        include: { ...ON_A_PIECE.include, chart: { select: { name: true } } },
      },
    },
    orderBy: { name: "asc" },
  });
}
