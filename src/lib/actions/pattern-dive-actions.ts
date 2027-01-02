"use server";

import type { Prisma } from "@/generated/prisma/client";
import { requireAuth } from "@/lib/auth-guard";
import { listCoverKey } from "@/lib/utils/cover-keys";
import {
  calculateFormalKitPercent,
  calculateKittingPercent,
  canKitUpFirst,
} from "@/lib/utils/kitting";
import { FINISHED_STATUSES } from "@/lib/utils/series-progress";
import { partsInLine } from "@/lib/utils/parts-tally";
import { chartTotalStitches, PROJECT_PARTS_SELECT } from "@/lib/utils/size-category";
import { assertFabricCanLink, FabricLinkError } from "@/lib/actions/fabric-links";
import { holdProject } from "@/lib/actions/project-progress";
import { reworkCalculatedNeeds } from "@/lib/actions/thread-need-rework";
import { countFor } from "@/components/features/supply-table/thread-need";
import { NOT_STARTED_STATUSES } from "@/lib/utils/status";
import { prisma } from "@/lib/db";
import {
  EMPTY_PROJECT_SUPPLIES,
  summariseProjectSupplies,
  totalSupplyRollup,
} from "@/lib/queries/project-supplies";
import { PIECE_SELECT, sharedPiece } from "@/lib/queries/shared-projects";
import { calculateRequiredFabricSize, classifyFabricFit } from "@/lib/utils/fabric-calculator";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import type { SharedPiece } from "@/types/shared-projects";
import type { WhatsNextProject, FabricRequirementRow, StorageGroup } from "@/types/session";

const idSchema = z.string().min(1);

/** The pieces of `count` first, each group in the order it came; `null` leaves the list as it is. */
function leadWith<T extends { count: number }>(count: number | null, pieces: T[]): T[] {
  if (count === null) return pieces;
  return [...pieces.filter((f) => f.count === count), ...pieces.filter((f) => f.count !== count)];
}

/** The pieces the projects it shares with are on, each once, its own left out. */
function piecesToJoin({
  fabric: own,
  group,
}: {
  fabric: { id: string } | null;
  group: { projects: { fabric: Parameters<typeof sharedPiece>[0] | null }[] } | null;
}): SharedPiece[] {
  const pieces = new Map<string, SharedPiece>();
  for (const { fabric } of group?.projects ?? []) {
    if (fabric && fabric.id !== own?.id) pieces.set(fabric.id, sharedPiece(fabric));
  }
  return [...pieces.values()];
}

/** Beth's line for "kitted enough to start": a last thread or two may still be to buy. */
const KITTED_ENOUGH_PERCENT = 90;

/**
 * What's Next's two lists. `start` is the projects not yet started that are flagged wantToStartNext
 * or kitted enough to start. `kit` is the rest of those marked "Kit up first" that still need
 * something, started or not.
 * Ranked by (1) wantToStartNext, (2) kitting %, (3) dateAdded.
 */
export async function getWhatsNextProjects(): Promise<WhatsNextProject[]> {
  const user = await requireAuth();

  const project = {
    userId: user.id,
    OR: [
      { status: { in: NOT_STARTED_STATUSES } },
      { kitUpFirst: true, status: { notIn: [...FINISHED_STATUSES] } },
    ],
  } satisfies Prisma.ProjectWhereInput;

  // The kitting figure needs a few totals per project, not the rows behind them, so the junction
  // tables are read as group rows rather than dragged across whole.
  const [charts, supplies] = await Promise.all([
    prisma.chart.findMany({
      where: { project },
      select: {
        id: true,
        name: true,
        isFormalKit: true,
        coverImageUrl: true,
        coverThumbnailUrl: true,
        stitchCount: true,
        stitchesWide: true,
        stitchesHigh: true,
        dateAdded: true,
        designer: { select: { name: true } },
        project: {
          select: {
            id: true,
            status: true,
            wantToStartNext: true,
            kitUpFirst: true,
            fabric: { select: { id: true } },
            ...PROJECT_PARTS_SELECT,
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
      const projectSupplies = supplies.get(p.id) ?? EMPTY_PROJECT_SUPPLIES;
      const kittingPercent = c.isFormalKit
        ? calculateFormalKitPercent(projectSupplies)
        : calculateKittingPercent(totalSupplyRollup(projectSupplies), p.fabric !== null);
      const somethingToKit = canKitUpFirst({
        status: p.status,
        isFormalKit: c.isFormalKit,
        hasFabric: p.fabric !== null,
        supplies: projectSupplies,
      });
      const notStarted = NOT_STARTED_STATUSES.includes(p.status);
      // Starting a chart leaves its star saved, where no screen shows it or lets it be cleared.
      const wantToStartNext = notStarted && p.wantToStartNext;
      const readyToStart =
        wantToStartNext || (notStarted && kittingPercent >= KITTED_ENOUGH_PERCENT);

      return {
        chartId: c.id,
        chartName: c.name,
        coverThumbnailUrl: listCoverKey(c),
        designerName: c.designer?.name ?? null,
        status: p.status,
        wantToStartNext,
        kitUpFirst: somethingToKit && p.kitUpFirst,
        canKitUpFirst: somethingToKit,
        list: readyToStart ? ("start" as const) : ("kit" as const),
        kittingPercent,
        dateAdded: c.dateAdded,
        totalStitches: chartTotalStitches(c, p),
        partsLine: partsInLine(p),
      };
    })
    .filter((p) => p.list === "start" || p.kitUpFirst);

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
 *
 * A shared project is also offered every piece another of its shared projects is on, whatever its
 * count and never judged for fit: how several designs sit on one piece is Beth's to say (D-148 ④).
 */
export async function getFabricRequirements(): Promise<FabricRequirementRow[]> {
  const user = await requireAuth();

  const [charts, unassignedFabrics] = await Promise.all([
    prisma.chart.findMany({
      where: {
        project: { userId: user.id },
        stitchesWide: { gt: 0 },
        stitchesHigh: { gt: 0 },
      },
      select: {
        id: true,
        name: true,
        isFormalKit: true,
        coverImageUrl: true,
        coverThumbnailUrl: true,
        stitchCount: true,
        stitchesWide: true,
        stitchesHigh: true,
        designer: { select: { name: true } },
        project: {
          select: {
            id: true,
            overCount: true,
            plannedFabricCount: true,
            ...PROJECT_PARTS_SELECT,
            fabric: {
              select: {
                id: true,
                name: true,
                count: true,
                shortestEdgeInches: true,
                longestEdgeInches: true,
                brand: { select: { name: true } },
                linkedProjects: { select: { id: true } },
              },
            },
            group: {
              select: {
                projects: {
                  where: { fabric: { linkedProjects: { every: { userId: user.id } } } },
                  orderBy: [{ groupJoinedAt: "asc" }, { id: "asc" }],
                  select: { fabric: { select: PIECE_SELECT } },
                },
              },
            },
          },
        },
      },
    }),
    prisma.fabric.findMany({
      where: { linkedProjects: { none: {} } },
      select: {
        id: true,
        name: true,
        count: true,
        shortestEdgeInches: true,
        longestEdgeInches: true,
        brand: { select: { name: true } },
      },
    }),
  ]);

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
        const state = classifyFabricFit(piece, c.stitchesWide, c.stitchesHigh, overCount);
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
        isFormalKit: c.isFormalKit,
        coverThumbnailUrl: listCoverKey(c),
        designerName: c.designer?.name ?? null,
        stitchesWide: c.stitchesWide,
        stitchesHigh: c.stitchesHigh,
        totalStitches: chartTotalStitches(c, p),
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
        sharedPieces: piecesToJoin(p),
        isOnSharedPiece: (p.fabric?.linkedProjects.length ?? 0) > 1,
      };
    });
}

/**
 * Groups projects by storage location and fabrics into "No Location".
 * Named locations sorted alphabetically, "No Location" always last.
 */
export async function getStorageGroups(): Promise<StorageGroup[]> {
  const user = await requireAuth();

  const [projects, fabrics] = await Promise.all([
    prisma.project.findMany({
      where: { userId: user.id },
      select: {
        id: true,
        status: true,
        storageLocationId: true,
        storageLocation: { select: { id: true, name: true } },
        chart: { select: { id: true, name: true, coverImageUrl: true, coverThumbnailUrl: true } },
      },
    }),
    // Fabrics (no storageLocationId -- go into "No Location")
    prisma.fabric.findMany({
      // Hers and the spare ones: no project of anyone else's is on them
      where: { linkedProjects: { every: { userId: user.id } } },
      select: {
        id: true,
        name: true,
        count: true,
        brand: { select: { name: true } },
      },
    }),
  ]);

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
      coverThumbnailUrl: listCoverKey(p.chart),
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
 * Puts a project on a piece of fabric, in place of any piece it was on.
 * Verifies project ownership before linking.
 */
export async function assignFabricToProject(fabricId: string, projectId: string) {
  const user = await requireAuth();

  const parsedProject = idSchema.safeParse(projectId);
  if (!parsedProject.success) {
    return { success: false as const, error: "Project not found" };
  }
  const parsedFabric = idSchema.safeParse(fabricId);
  if (!parsedFabric.success) {
    return { success: false as const, error: "Fabric not found" };
  }
  const ids = { project: parsedProject.data, fabric: parsedFabric.data };

  try {
    const project = await prisma.project.findUnique({
      where: { id: ids.project },
      select: {
        userId: true,
        chartId: true,
        fabricId: true,
      },
    });
    if (!project || project.userId !== user.id) {
      return { success: false as const, error: "Project not found" };
    }

    await prisma.$transaction(async (tx) => {
      await holdProject(tx, ids.project);
      await assertFabricCanLink(tx, ids.fabric, user.id, ids.project);

      await tx.project.update({
        where: { id: ids.project },
        data: { fabricId: ids.fabric },
      });

      if (project.fabricId !== ids.fabric) {
        await reworkCalculatedNeeds(tx, ids.project);
      }
    });

    revalidatePath(`/charts/${project.chartId}`);
    revalidatePath("/charts");
    revalidatePath("/shopping");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const };
  } catch (error) {
    if (error instanceof FabricLinkError) {
      return { success: false as const, error: error.message };
    }
    console.error("assignFabricToProject error:", error);
    return { success: false as const, error: "Failed to assign fabric" };
  }
}

/**
 * Unlinks a project's fabric, returning the piece to the stash. A project with no fabric is
 * already in the asked-for state, so it succeeds without a write.
 */
export async function unassignFabricFromProject(projectId: string) {
  const user = await requireAuth();

  const parsed = idSchema.safeParse(projectId);
  if (!parsed.success) {
    return { success: false as const, error: "Project not found" };
  }

  try {
    const project = await prisma.project.findUnique({
      where: { id: parsed.data },
      select: { userId: true, chartId: true, fabricId: true },
    });
    if (!project || project.userId !== user.id) {
      return { success: false as const, error: "Project not found" };
    }

    if (project.fabricId) {
      await prisma.$transaction(async (tx) => {
        await tx.project.update({ where: { id: parsed.data }, data: { fabricId: null } });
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
