"use server";

import type { Prisma } from "@/generated/prisma/client";
import { requireAuth } from "@/lib/auth-guard";
import { FABRIC_ALREADY_LINKED } from "@/lib/utils/action-errors";
import { chartTotalStitches } from "@/lib/utils/size-category";
import { reworkCalculatedNeeds } from "@/lib/actions/thread-need-rework";
import { countFor } from "@/components/features/supply-table/thread-need";
import { prisma } from "@/lib/db";
import {
  EMPTY_PROJECT_SUPPLIES,
  summariseProjectSupplies,
  totalSupplyRollup,
} from "@/lib/queries/project-supplies";
import { calculateRequiredFabricSize, classifyFabricFit } from "@/lib/utils/fabric-calculator";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import type { WhatsNextProject, FabricRequirementRow, StorageGroup } from "@/types/session";

/** The pieces of `count` first, each group in the order it came; `null` leaves the list as it is. */
function leadWith<T extends { count: number }>(count: number | null, pieces: T[]): T[] {
  if (count === null) return pieces;
  return [...pieces.filter((f) => f.count === count), ...pieces.filter((f) => f.count !== count)];
}

/**
 * Only UNSTARTED and KITTED projects.
 * Ranked by (1) wantToStartNext, (2) kitting %, (3) dateAdded.
 */
export async function getWhatsNextProjects(): Promise<WhatsNextProject[]> {
  const user = await requireAuth();

  const project = {
    userId: user.id,
    status: { in: ["UNSTARTED", "KITTED"] },
  } satisfies Prisma.ProjectWhereInput;

  // The kitting figure needs three sums per project, not the rows behind them, so the junction
  // tables are read as one group row per project rather than dragged across whole.
  const [charts, supplies] = await Promise.all([
    prisma.chart.findMany({
      where: { project },
      include: {
        designer: { select: { name: true } },
        project: {
          select: {
            id: true,
            status: true,
            wantToStartNext: true,
            fabric: { select: { id: true } },
          },
        },
      },
    }),
    summariseProjectSupplies(project),
  ]);

  const projects: WhatsNextProject[] = charts
    .filter((c) => c.project)
    .map((c) => {
      const p = c.project!;
      const supplyTotals = totalSupplyRollup(supplies.get(p.id) ?? EMPTY_PROJECT_SUPPLIES);

      // Fabric counts as 1 supply item
      const fabricRequired = 1;
      const fabricAcquired = p.fabric ? 1 : 0;

      const totalRequired = supplyTotals.required + fabricRequired;
      const totalAcquired = supplyTotals.acquired + fabricAcquired;

      const hasSupplyItems = supplyTotals.count > 0;
      const knownPercent = !hasSupplyItems ? 0 : Math.round((totalAcquired / totalRequired) * 100);
      // A line whose need is unknown is still to buy, so the kit can never read complete while
      // one exists. Those lines add nothing to either sum — how much of the percentage they
      // should weigh is not yet decided — so for now the figure stops at 99.
      const kittingPercent = supplyTotals.unknown > 0 ? Math.min(knownPercent, 99) : knownPercent;

      return {
        chartId: c.id,
        chartName: c.name,
        coverThumbnailUrl: c.coverThumbnailUrl,
        designerName: c.designer?.name ?? null,
        status: p.status,
        wantToStartNext: p.wantToStartNext,
        kittingPercent,
        dateAdded: c.dateAdded,
        totalStitches: chartTotalStitches(c),
      };
    });

  // Ranking: wantToStartNext first, then kitting % desc, then dateAdded asc
  projects.sort((a, b) => {
    if (a.wantToStartNext !== b.wantToStartNext) return a.wantToStartNext ? -1 : 1;
    if (a.kittingPercent !== b.kittingPercent) return b.kittingPercent - a.kittingPercent;
    return a.dateAdded.getTime() - b.dateAdded.getTime();
  });

  return projects;
}

/**
 * Returns all projects with stitch dimensions, calculating required fabric size with
 * `fabric-calculator.ts` and matching against the unassigned fabric stash.
 *
 * A project with no fabric assigned is matched against every unassigned piece, each judged at
 * its own count; a project with fabric assigned is matched against pieces of that same count.
 * Either way only pieces that actually fit are returned (Beth's ruling, 2026-08-17, FAB-006).
 *
 * Every size here — the project's own requirement and each candidate's — divides by the
 * project's `overCount` (FAB-004). The count comes from the fabric, the over-count from the
 * project, including in the no-assigned-fabric branch: over-count is how Beth stitches this
 * project, not a property of the piece she might buy for it, and inferring one from the fabric
 * is open question Q-002.
 *
 * A piece with no size recorded cannot be judged either way, so it is counted rather than
 * silently dropped — otherwise an unmeasured stash reads as "nothing you own fits".
 *
 * A piece that misses the project's requirement but would have covered the over-one one comes
 * back in `overOneOnlyFabrics` rather than being hidden (FAB-007): a project may not have a
 * settled over-count, so dropping the piece assumes a decision Beth has not made. It is a
 * qualifier, never a match — `matchingFabrics` stays keyed to the project's own over-count.
 * Both branches get it, assigned fabric or not: over-count is the project's setting either way,
 * and FAB-006 states its fit rule for both halves alike.
 *
 * A project with no fabric linked but a count of its own saved lists the pieces of that count
 * first, in both lists, and every other piece that fits after them: the saved count is the one
 * Beth means to stitch at, but a piece of another count that fits is still hers to choose. With
 * no saved count nothing leads, since the calculator's default is not a count she picked.
 */
export async function getFabricRequirements(): Promise<FabricRequirementRow[]> {
  const user = await requireAuth();

  // Get all projects with stitch dimensions
  const charts = await prisma.chart.findMany({
    where: {
      project: { userId: user.id },
      stitchesWide: { gt: 0 },
      stitchesHigh: { gt: 0 },
    },
    include: {
      designer: { select: { name: true } },
      project: {
        select: {
          id: true,
          overCount: true,
          plannedFabricCount: true,
          fabric: {
            select: {
              id: true,
              name: true,
              count: true,
              shortestEdgeInches: true,
              longestEdgeInches: true,
              brand: { select: { name: true } },
            },
          },
        },
      },
    },
  });

  // Get all unassigned fabrics for matching
  const unassignedFabrics = await prisma.fabric.findMany({
    where: { linkedProjectId: null },
    include: { brand: { select: { name: true } } },
  });

  type StashPiece = (typeof unassignedFabrics)[number];
  type CandidatePool = { measurable: StashPiece[]; unmeasuredCount: number };

  // The stash is sorted into pools once rather than re-scanned per chart: a project with fabric
  // assigned draws from its own count, one with none is judged against the whole stash. A piece
  // with no size recorded cannot be judged either way, so each pool carries its own tally of them.
  const wholeStash: CandidatePool = { measurable: [], unmeasuredCount: 0 };
  const byCount = new Map<number, CandidatePool>();
  const noCandidates: CandidatePool = { measurable: [], unmeasuredCount: 0 };

  for (const piece of unassignedFabrics) {
    let pool = byCount.get(piece.count);
    if (!pool) {
      pool = { measurable: [], unmeasuredCount: 0 };
      byCount.set(piece.count, pool);
    }

    if (piece.count > 0 && piece.shortestEdgeInches > 0 && piece.longestEdgeInches > 0) {
      pool.measurable.push(piece);
      wholeStash.measurable.push(piece);
    } else {
      pool.unmeasuredCount += 1;
      wholeStash.unmeasuredCount += 1;
    }
  }

  const toCandidate = (f: StashPiece) => ({
    id: f.id,
    name: f.name,
    brandName: f.brand.name,
    count: f.count,
    shortestEdgeInches: f.shortestEdgeInches,
    longestEdgeInches: f.longestEdgeInches,
  });

  return charts
    .filter((c) => c.project)
    .map((c) => {
      const p = c.project!;
      // Prisma types overCount as Int; the write boundary constrains it to the domain's 1 | 2.
      const overCount = p.overCount as 1 | 2;
      const fabricCount = p.fabric?.count ?? null;
      // A count of 0 is nonsense data the validation boundary forbids; treat it as no count at
      // all rather than dividing by it.
      const usableCount = fabricCount !== null && fabricCount > 0 ? fabricCount : null;

      const required =
        usableCount === null
          ? null
          : calculateRequiredFabricSize(c.stitchesWide, c.stitchesHigh, usableCount, overCount);
      const requiredWidth = required?.requiredWidthInches ?? null;
      const requiredHeight = required?.requiredHeightInches ?? null;

      const assignedFabric = p.fabric
        ? {
            id: p.fabric.id,
            name: p.fabric.name,
            brandName: p.fabric.brand.name,
            count: p.fabric.count,
            shortestEdgeInches: p.fabric.shortestEdgeInches,
            longestEdgeInches: p.fabric.longestEdgeInches,
          }
        : null;

      const candidates =
        usableCount === null ? wholeStash : (byCount.get(usableCount) ?? noCandidates);

      // One pass, one verdict per piece: the pairs that fit nothing never become objects.
      const matchingFabrics: ReturnType<typeof toCandidate>[] = [];
      const overOneOnlyFabrics: ReturnType<typeof toCandidate>[] = [];

      for (const piece of candidates.measurable) {
        const state = classifyFabricFit(
          piece,
          c.stitchesWide,
          c.stitchesHigh,
          piece.count,
          overCount,
        );
        if (state === "fits") matchingFabrics.push(toCandidate(piece));
        else if (state === "fits-over-one-only") overOneOnlyFabrics.push(toCandidate(piece));
      }

      const plannedFabricCount = p.plannedFabricCount ?? null;
      const leadCount =
        p.fabric === null && plannedFabricCount !== null
          ? countFor({ fabricCount: undefined, plannedFabricCount })
          : null;

      return {
        chartId: c.id,
        projectId: p.id,
        chartName: c.name,
        coverThumbnailUrl: c.coverThumbnailUrl,
        designerName: c.designer?.name ?? null,
        stitchesWide: c.stitchesWide,
        stitchesHigh: c.stitchesHigh,
        totalStitches: chartTotalStitches(c),
        fabricCount,
        overCount,
        fabricName: p.fabric?.name ?? null,
        fabricId: p.fabric?.id ?? null,
        requiredWidth,
        requiredHeight,
        assignedFabric,
        matchingFabrics: leadWith(leadCount, matchingFabrics),
        overOneOnlyFabrics: leadWith(leadCount, overOneOnlyFabrics),
        unmeasuredCandidateCount: candidates.unmeasuredCount,
      };
    });
}

/**
 * Groups projects by storage location and fabrics into "No Location".
 * Named locations sorted alphabetically, "No Location" always last.
 */
export async function getStorageGroups(): Promise<StorageGroup[]> {
  const user = await requireAuth();

  // Projects with storage locations
  const projects = await prisma.project.findMany({
    where: { userId: user.id },
    select: {
      id: true,
      status: true,
      storageLocationId: true,
      storageLocation: { select: { id: true, name: true } },
      chart: { select: { id: true, name: true, coverThumbnailUrl: true } },
    },
  });

  // Fabrics (no storageLocationId -- go into "No Location")
  const fabrics = await prisma.fabric.findMany({
    where: {
      OR: [
        { linkedProject: { userId: user.id } },
        { linkedProjectId: null }, // Unassigned fabrics
      ],
    },
    select: {
      id: true,
      name: true,
      count: true,
      brand: { select: { name: true } },
    },
  });

  // Group by storage location
  const groups = new Map<string | null, StorageGroup>();

  for (const p of projects) {
    const locId = p.storageLocationId;
    const locName = p.storageLocation?.name ?? "No Location";

    if (!groups.has(locId)) {
      groups.set(locId, { locationId: locId, locationName: locName, items: [] });
    }

    groups.get(locId)!.items.push({
      type: "project",
      id: p.chart.id, // chartId for navigation
      name: p.chart.name,
      coverThumbnailUrl: p.chart.coverThumbnailUrl,
      status: p.status,
    });
  }

  // Fabrics go into "No Location" group
  if (fabrics.length > 0) {
    if (!groups.has(null)) {
      groups.set(null, {
        locationId: null,
        locationName: "No Location",
        items: [],
      });
    }
    for (const f of fabrics) {
      groups.get(null)!.items.push({
        type: "fabric",
        id: f.id,
        name: f.name,
        coverThumbnailUrl: null,
        fabricCount: f.count,
        brandName: f.brand.name,
      });
    }
  }

  // Sort: named locations alphabetically, "No Location" last
  return Array.from(groups.values()).sort((a, b) => {
    if (a.locationId === null) return 1;
    if (b.locationId === null) return -1;
    return a.locationName.localeCompare(b.locationName);
  });
}

/**
 * Links a fabric to a project, unlinking any previously linked fabric.
 * Verifies project ownership before linking.
 */
export async function assignFabricToProject(fabricId: string, projectId: string) {
  const user = await requireAuth();

  // Verify project ownership
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: {
      userId: true,
      chartId: true,
      fabric: { select: { id: true } },
    },
  });
  if (!project || project.userId !== user.id) {
    return { success: false as const, error: "Project not found" };
  }

  // Atomic unlink + availability check + link (WR-01, WR-03)
  try {
    await prisma.$transaction(async (tx) => {
      // Check fabric is not already linked to another project (WR-03)
      const fabric = await tx.fabric.findUnique({
        where: { id: fabricId },
        select: { linkedProjectId: true },
      });
      if (fabric?.linkedProjectId && fabric.linkedProjectId !== projectId) {
        throw new Error("FABRIC_ALREADY_LINKED");
      }

      // Unlink previous fabric if any
      if (project.fabric && project.fabric.id !== fabricId) {
        await tx.fabric.update({
          where: { id: project.fabric.id },
          data: { linkedProjectId: null },
        });
      }

      // Link new fabric
      await tx.fabric.update({
        where: { id: fabricId },
        data: { linkedProjectId: projectId },
      });

      if (project.fabric?.id !== fabricId) {
        await reworkCalculatedNeeds(tx, projectId);
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message === "FABRIC_ALREADY_LINKED") {
      return { success: false as const, error: FABRIC_ALREADY_LINKED };
    }
    console.error("assignFabricToProject error:", error);
    return { success: false as const, error: "Failed to assign fabric" };
  }

  revalidatePath(`/charts/${project.chartId}`);
  revalidatePath("/charts");
  revalidatePath("/shopping");
  revalidateTag("stats", { expire: 0 });
  return { success: true as const };
}

/**
 * Unlinks a project's fabric, returning the piece to the stash. A project with no fabric is
 * already in the asked-for state, so it succeeds without a write.
 */
export async function unassignFabricFromProject(projectId: string) {
  const user = await requireAuth();

  const parsed = z.string().min(1).safeParse(projectId);
  if (!parsed.success) {
    return { success: false as const, error: "Project not found" };
  }

  try {
    const project = await prisma.project.findUnique({
      where: { id: parsed.data },
      select: { userId: true, chartId: true, fabric: { select: { id: true } } },
    });
    if (!project || project.userId !== user.id) {
      return { success: false as const, error: "Project not found" };
    }

    const linkedFabric = project.fabric;
    if (linkedFabric) {
      await prisma.$transaction(async (tx) => {
        await tx.fabric.update({
          where: { id: linkedFabric.id },
          data: { linkedProjectId: null },
        });
        await reworkCalculatedNeeds(tx, parsed.data);
      });
    }

    revalidatePath(`/charts/${project.chartId}`);
    revalidatePath("/charts");
    revalidatePath("/shopping");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const };
  } catch (error) {
    console.error("unassignFabricFromProject error:", error);
    return { success: false as const, error: "Failed to remove fabric" };
  }
}
