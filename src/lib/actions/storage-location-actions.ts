"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { storageLocationSchema } from "@/lib/validations/storage";
import type { StorageLocationInput } from "@/lib/validations/storage";
import type { StorageLocationWithStats, StorageLocationDetail } from "@/types/storage";
import { firstValidationMessage, isDuplicateKeyError } from "@/lib/utils/action-errors";

export async function createStorageLocation(formData: StorageLocationInput) {
  const user = await requireAuth();

  try {
    const validated = storageLocationSchema.parse(formData);
    const location = await prisma.storageLocation.create({
      data: { ...validated, userId: user.id },
    });
    revalidatePath("/storage");
    return { success: true as const, location };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    if (isDuplicateKeyError(error)) {
      return {
        success: false as const,
        error: "A storage location with that name already exists",
      };
    }
    console.error("createStorageLocation error:", error);
    return { success: false as const, error: "Failed to create storage location" };
  }
}

export async function updateStorageLocation(id: string, formData: StorageLocationInput) {
  const user = await requireAuth();

  try {
    const validated = storageLocationSchema.parse(formData);
    const location = await prisma.storageLocation.update({
      where: { id, userId: user.id },
      data: validated,
    });
    revalidatePath("/storage");
    revalidatePath(`/storage/${id}`);
    return { success: true as const, location };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    if (isDuplicateKeyError(error)) {
      return {
        success: false as const,
        error: "A storage location with that name already exists",
      };
    }
    console.error("updateStorageLocation error:", error);
    return { success: false as const, error: "Failed to update storage location" };
  }
}

export async function deleteStorageLocation(id: string) {
  const user = await requireAuth();

  try {
    const existing = await prisma.storageLocation.findUnique({
      where: { id },
      select: { userId: true },
    });
    if (!existing || existing.userId !== user.id) {
      return { success: false as const, error: "Location not found" };
    }

    await prisma.$transaction([
      prisma.project.updateMany({
        where: { storageLocationId: id, userId: user.id },
        data: { storageLocationId: null },
      }),
      prisma.storageLocation.delete({ where: { id, userId: user.id } }),
    ]);

    revalidatePath("/storage");
    revalidatePath("/charts");
    return { success: true as const };
  } catch (error) {
    console.error("deleteStorageLocation error:", error);
    return { success: false as const, error: "Failed to delete storage location" };
  }
}

export async function getStorageLocationsWithStats(): Promise<StorageLocationWithStats[]> {
  const user = await requireAuth();

  const locations = await prisma.storageLocation.findMany({
    where: { userId: user.id },
    include: { _count: { select: { projects: true } } },
    orderBy: { name: "asc" },
  });
  return locations.map((l) => ({
    id: l.id,
    name: l.name,
    description: l.description,
    projectCount: l._count.projects,
  }));
}

export async function getStorageLocationDetail(id: string): Promise<StorageLocationDetail | null> {
  const user = await requireAuth();

  const location = await prisma.storageLocation.findUnique({
    where: { id, userId: user.id },
    include: {
      projects: {
        select: {
          id: true,
          status: true,
          chart: {
            select: { id: true, name: true, coverThumbnailUrl: true, isFormalKit: true },
          },
          fabric: {
            select: { name: true, count: true, type: true },
          },
        },
      },
    },
  });

  if (!location) return null;

  return {
    id: location.id,
    name: location.name,
    description: location.description,
    projects: location.projects.map((p) => ({
      id: p.id,
      status: p.status,
      chart: p.chart,
      fabric: p.fabric,
    })),
  };
}
