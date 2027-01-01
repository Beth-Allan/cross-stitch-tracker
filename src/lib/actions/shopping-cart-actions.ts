"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { saveLineHave, writeHave } from "@/lib/actions/shared-supplies";
import { requireAuth } from "@/lib/auth-guard";
import { listCoverKey } from "@/lib/utils/cover-keys";
import { soFarOf } from "@/lib/utils/colour-stitches";
import { summariseSharedSupplies } from "@/lib/queries/project-supplies";
import { canKitUpFirst, hasCeiling } from "@/lib/utils/kitting";
import { prisma } from "@/lib/db";
import { mapFocalPoint } from "@/types/focal-point";
import type { ShoppingCartData } from "@/types/dashboard";
import { firstValidationMessage } from "@/lib/utils/action-errors";
import { wholeNumber, ZOD3_WORDING } from "@/lib/validations/fields";
import { lineNameOf } from "@/lib/utils/supply-label";
import { chartTotal, PART_SIZE_SELECT } from "@/lib/utils/size-category";

const updateSupplyAcquiredSchema = z.object({
  type: z.enum(["thread", "bead", "specialty"]),
  junctionId: z.string().min(1),
  acquiredQuantity: wholeNumber("Quantity").min(0, ZOD3_WORDING.atLeast(0)),
});

export async function getShoppingCartData(): Promise<ShoppingCartData> {
  const user = await requireAuth();

  const where = {
    userId: user.id,
    status: { notIn: ["FINISHED", "FFO"] },
  } satisfies Prisma.ProjectWhereInput;

  const readProjects = prisma.project.findMany({
    where,
    // Unordered, a project could move within its group each time its mark was clicked.
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    include: {
      chart: {
        select: {
          name: true,
          isFormalKit: true,
          stitchCount: true,
          stitchesWide: true,
          stitchesHigh: true,
          coverImageUrl: true,
          coverThumbnailUrl: true,
          focalPointX: true,
          focalPointY: true,
          designer: { select: { name: true } },
        },
      },
      projectThreads: {
        where: { notInUse: false },
        include: {
          thread: { include: { brand: true, line: { select: { name: true } } } },
          parts: { select: { stitchCount: true } },
        },
      },
      projectBeads: {
        where: { notInUse: false },
        include: { bead: { include: { brand: true } } },
      },
      projectSpecialty: {
        where: { notInUse: false },
        include: { specialtyItem: { include: { brand: true } } },
      },
      fabric: { select: { name: true } },
      parts: { select: PART_SIZE_SELECT },
    },
  });

  const [saved, shared] = await Promise.all([readProjects, summariseSharedSupplies(where)]);

  const projects = saved.map((p) => ({
    ...p,
    projectThreads: p.projectThreads.map((pt) => ({
      ...pt,
      soFar: soFarOf(pt, { partsIn: p.parts.length, partsExpected: p.partsExpected }),
    })),
  }));

  // A formal kit comes with its fabric and floss (KIT-008), so neither is ever something to buy.
  const hasFabric = (p: (typeof projects)[number]) => p.chart.isFormalKit || Boolean(p.fabric);
  const needsFabric = (p: (typeof projects)[number]) =>
    !hasFabric(p) && p.chart.stitchesWide > 0 && p.chart.stitchesHigh > 0;
  const threadsToGather = (p: (typeof projects)[number]) =>
    p.chart.isFormalKit ? [] : p.projectThreads;

  const somethingToKit = (p: (typeof projects)[number]) =>
    canKitUpFirst({
      status: p.status,
      isFormalKit: p.chart.isFormalKit,
      hasFabric: hasFabric(p),
      supplies: shared.get(p.id) ?? {
        threads: p.projectThreads,
        beads: p.projectBeads,
        specialty: p.projectSpecialty,
      },
    });

  const cartProjects = projects.map((p) => ({
    projectId: p.id,
    chartId: p.chartId,
    projectName: p.chart.name,
    designerName: p.chart.designer?.name ?? null,
    coverThumbnailUrl: listCoverKey(p.chart),
    ...mapFocalPoint(p.chart.focalPointX, p.chart.focalPointY),
    status: p.status,
    threadCount: threadsToGather(p).length,
    beadCount: p.projectBeads.length,
    specialtyCount: p.projectSpecialty.length,
    fabricNeeded: needsFabric(p),
    hasFabric: hasFabric(p),
    canKitUpFirst: somethingToKit(p),
    kitUpFirst: p.kitUpFirst && somethingToKit(p),
    total: chartTotal(p.chart, p),
  }));

  const threads = projects.flatMap((p) =>
    threadsToGather(p).map((pt) => ({
      junctionId: pt.id,
      supplyId: pt.threadId,
      brandName: pt.thread.brand.name,
      lineName: lineNameOf(pt.thread.line.name),
      code: pt.thread.colorCode,
      colorName: pt.thread.colorName,
      hexColor: pt.thread.hexColor,
      discontinued: pt.thread.discontinued,
      substituteNote: pt.thread.substituteNote,
      quantityRequired: pt.quantityRequired,
      quantityAcquired: pt.quantityAcquired,
      soFar: pt.soFar,
      unit: "skeins",
      projectId: p.id,
      projectName: p.chart.name,
    })),
  );

  const beads = projects.flatMap((p) =>
    p.projectBeads.map((pb) => ({
      junctionId: pb.id,
      supplyId: pb.beadId,
      brandName: pb.bead.brand.name,
      lineName: lineNameOf(pb.bead.line),
      code: pb.bead.productCode,
      colorName: pb.bead.colorName,
      hexColor: pb.bead.hexColor,
      discontinued: pb.bead.discontinued,
      substituteNote: pb.bead.substituteNote,
      quantityRequired: pb.quantityRequired,
      quantityAcquired: pb.quantityAcquired,
      unit: "packs",
      projectId: p.id,
      projectName: p.chart.name,
    })),
  );

  const specialty = projects.flatMap((p) =>
    p.projectSpecialty.map((ps) => ({
      junctionId: ps.id,
      supplyId: ps.specialtyItemId,
      brandName: ps.specialtyItem.brand.name,
      lineName: null,
      code: ps.specialtyItem.productCode,
      colorName: ps.specialtyItem.colorName,
      hexColor: ps.specialtyItem.hexColor,
      quantityRequired: ps.quantityRequired,
      quantityAcquired: ps.quantityAcquired,
      unit: "packs",
      projectId: p.id,
      projectName: p.chart.name,
    })),
  );

  const fabrics = projects.filter(needsFabric).map((p) => ({
    projectId: p.id,
    projectName: p.chart.name,
    stitchesWide: p.chart.stitchesWide,
    stitchesHigh: p.chart.stitchesHigh,
    hasFabric: false,
    fabricName: null,
  }));

  return { projects: cartProjects, threads, beads, specialty, fabrics };
}

/** Answers with the have it saved where projects share it, which can be less than was asked for. */
export async function updateSupplyAcquired(
  type: "thread" | "bead" | "specialty",
  junctionId: string,
  acquiredQuantity: number,
): Promise<{ success: true; have?: number } | { success: false; error: string }> {
  const user = await requireAuth();

  // Validate input
  const parseResult = updateSupplyAcquiredSchema.safeParse({
    type,
    junctionId,
    acquiredQuantity,
  });
  if (!parseResult.success) {
    return { success: false, error: firstValidationMessage(parseResult.error) };
  }

  try {
    // Look up junction record with project ownership check
    let record: {
      id: string;
      quantityRequired: number | null;
      quantityAcquired: number;
      soFar?: string | null;
      project: { userId: string; groupId: string | null };
    } | null = null;

    if (type === "thread") {
      const line = await prisma.projectThread.findUnique({
        where: { id: junctionId },
        select: {
          id: true,
          quantityRequired: true,
          quantityAcquired: true,
          stitchCount: true,
          isNeedOverridden: true,
          parts: { select: { stitchCount: true } },
          project: {
            select: {
              userId: true,
              groupId: true,
              partsExpected: true,
              _count: { select: { parts: true } },
            },
          },
        },
      });
      record = line && {
        ...line,
        soFar: soFarOf(line, {
          partsIn: line.project._count.parts,
          partsExpected: line.project.partsExpected,
        }),
      };
    } else if (type === "bead") {
      record = await prisma.projectBead.findUnique({
        where: { id: junctionId },
        select: {
          id: true,
          quantityRequired: true,
          quantityAcquired: true,
          project: { select: { userId: true, groupId: true } },
        },
      });
    } else {
      record = await prisma.projectSpecialty.findUnique({
        where: { id: junctionId },
        select: {
          id: true,
          quantityRequired: true,
          quantityAcquired: true,
          project: { select: { userId: true, groupId: true } },
        },
      });
    }

    if (!record) {
      return { success: false, error: "Record not found" };
    }

    // IDOR protection: verify ownership
    if (record.project.userId !== user.id) {
      return { success: false, error: "Unauthorized" };
    }

    const { groupId } = record.project;
    if (groupId) {
      const line = { kind: type, id: junctionId, have: acquiredQuantity };
      const have = await prisma.$transaction((tx) => saveLineHave(tx, user.id, groupId, line));
      revalidatePath("/shopping");
      revalidateTag("stats", { expire: 0 });
      return { success: true, have };
    }

    // A thread line whose need is unknown (THR-011) has no ceiling: `Math.min(n, null)` is 0, so it
    // would silently throw away what was bought. Nor has one that is only so far, which may need
    // more. What is already in hand is never cut back: a need can come out lower than what was
    // bought while it was open. The floor of 0 is the schema's, above.
    const clamped = hasCeiling(record)
      ? Math.min(acquiredQuantity, Math.max(record.quantityRequired, record.quantityAcquired))
      : acquiredQuantity;

    await writeHave(prisma, { kind: type, id: junctionId, have: clamped });

    revalidatePath("/shopping");
    revalidateTag("stats", { expire: 0 });
    return { success: true };
  } catch (error) {
    console.error("updateSupplyAcquired error:", error);
    return { success: false, error: "Failed to update supply" };
  }
}
