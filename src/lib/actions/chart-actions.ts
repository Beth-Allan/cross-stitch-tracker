"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { EMPTY_PROJECT_SUPPLIES, summariseProjectSupplies } from "@/lib/queries/project-supplies";
import { FABRIC_ALREADY_LINKED, firstValidationMessage } from "@/lib/utils/action-errors";
import { discardStoredObjects } from "@/lib/r2";
import {
  verifyNewChartFiles,
  type VerifiedChartFile,
} from "@/lib/actions/storage/chart-file-verification";
import {
  COVER_NO_LONGER_CURRENT,
  COVER_WARNING,
  optimizeCoverImage,
} from "@/lib/actions/storage/cover-optimization";
import { holdProject, writeThenRecalculate } from "@/lib/actions/project-progress";
import {
  addTo,
  CannotShareError,
  deletingOne,
  startWith,
} from "@/lib/actions/shared-project-members";
import { reworkCalculatedNeeds } from "@/lib/actions/thread-need-rework";
import { batchSupplySchema, chartFormSchema, newChartSchema } from "@/lib/validations/chart";
import { isChartsOwnKey } from "@/lib/validations/upload";
import type {
  BatchSupplyInput,
  ChartFormInput,
  ChartFormValidated,
  NewChartInput,
  NewChartValidated,
} from "@/lib/validations/chart";
import type { UpdateProjectSettingsInput } from "@/lib/validations/supply";
import { updateProjectSettingsSchema } from "@/lib/validations/supply";
import { parseCalendarDate } from "@/lib/utils/calendar-date";
import { KIT_CANNOT_SHARE, sharedProjectsPath } from "@/lib/utils/shared-projects";
import { PROJECT_STATUSES } from "@/lib/utils/status";
import { loadPartFigures } from "@/lib/queries/part-stitches";
import { PART_FIGURES_SELECT, PARTS_ORDER } from "@/lib/utils/logging-parts";
import { PARTS_OUT_SELECT } from "@/lib/utils/parts-out";
import { FINISHED_PARTS_COUNT } from "@/lib/utils/parts-tally";

/** Thrown inside a transaction so it rolls back, then returned as its own message. */
class FabricAlreadyLinkedError extends Error {
  constructor() {
    super(FABRIC_ALREADY_LINKED);
  }
}

/**
 * Throws unless the fabric is hers and free to join `projectId` — unlinked, or already on
 * that project. A fabric on another of her projects is refused rather than moved, as
 * `assignFabricToProject` does: a form left open from before the move would otherwise take
 * it, and the project it left would keep figures worked out for it.
 */
async function assertFabricCanLink(
  tx: Prisma.TransactionClient,
  fabricId: string,
  userId: string,
  projectId: string | null,
) {
  const target = await tx.fabric.findUnique({
    where: { id: fabricId },
    select: { linkedProjectId: true, linkedProject: { select: { userId: true } } },
  });
  if (!target || (target.linkedProject && target.linkedProject.userId !== userId)) {
    throw new Error("Fabric not found");
  }
  if (target.linkedProjectId && target.linkedProjectId !== projectId) {
    throw new FabricAlreadyLinkedError();
  }
}

/**
 * Whether the count typed for a chart is an approximate one. A chart with no count stores none and
 * no mark: its total is worked out from width × height wherever it is shown.
 */
function isApproximateCount(chart: ChartFormValidated["chart"]): boolean {
  return chart.stitchCount > 0 && chart.stitchCountApproximate;
}

/**
 * Create a chart + project inside an existing transaction, then link fabric
 * and share its supplies if asked. Shared by createChart and createChartWithSupplies to avoid
 * duplicating ~60 lines of creation + ownership logic.
 */
async function createChartAndProject(
  tx: Prisma.TransactionClient,
  validated: NewChartValidated,
  files: VerifiedChartFile[],
  userId: string,
) {
  const { chart, project, sharesWith } = validated;

  const result = await tx.chart.create({
    data: {
      name: chart.name,
      designerId: chart.designerId,
      seriesId: chart.seriesId,
      coverImageUrl: chart.coverImageUrl,
      coverThumbnailUrl: chart.coverThumbnailUrl,
      stitchCount: chart.stitchCount,
      stitchCountApproximate: isApproximateCount(chart),
      stitchesWide: chart.stitchesWide,
      stitchesHigh: chart.stitchesHigh,
      genres: {
        connect: chart.genreIds.map((id) => ({ id })),
      },
      isPaperChart: chart.isPaperChart,
      isFormalKit: chart.isFormalKit,
      isSAL: chart.isSAL,
      kitColorCount: chart.kitColorCount,
      notes: chart.notes,
      project: {
        create: {
          userId,
          status: project.status,
          storageLocationId: project.storageLocationId,
          stitchingAppId: project.stitchingAppId,
          needsOnionSkinning: project.needsOnionSkinning,
          startDate: project.startDate ? parseCalendarDate(project.startDate) : null,
          finishDate: project.finishDate ? parseCalendarDate(project.finishDate) : null,
          ffoDate: project.ffoDate ? parseCalendarDate(project.ffoDate) : null,
          wantToStartNext: project.wantToStartNext,
          preferredStartSeason: project.preferredStartSeason,
          startingStitches: project.startingStitches,
          // All a new project has done: it has no sessions and no parts yet.
          stitchesCompleted: project.startingStitches,
          strandCount: project.strandCount,
          overCount: project.overCount,
          wastePercent: project.wastePercent,
          plannedFabricCount: project.plannedFabricCount,
          partsExpected: project.partsExpected,
        },
      },
    },
    include: { project: true, designer: true, genres: true },
  });

  if (files.length > 0) {
    await tx.chartFile.createMany({
      data: files.map((f) => ({
        chartId: result.id,
        url: f.key,
        filename: f.filename,
        mimeType: f.mimeType,
        fileSize: f.fileSize,
      })),
    });
  }

  // Link fabric to the new project if provided
  if (project.fabricId && result.project) {
    await assertFabricCanLink(tx, project.fabricId, userId, null);
    await tx.fabric.update({
      where: { id: project.fabricId },
      data: { linkedProjectId: result.project.id },
    });
  }

  if (sharesWith && result.project) {
    const projectIds = [result.project.id];
    if (sharesWith.kind === "new") {
      await startWith(tx, userId, { name: sharesWith.name, projectIds });
    } else {
      await addTo(tx, userId, { sharedProjectsId: sharesWith.id, projectIds });
    }
  }

  return result;
}

/** What a chart just added has made stale, the shared projects it joined included. */
function refreshAfterCreate({ sharesWith }: NewChartValidated) {
  revalidatePath("/charts");
  revalidatePath("/series");
  revalidatePath("/fabric");
  if (sharesWith?.kind === "existing") {
    revalidatePath(sharedProjectsPath(sharesWith.id));
    revalidatePath("/charts/[id]", "page");
  }
  revalidateTag("stats", { expire: 0 });
}

/**
 * Whether a cover key the *form* submitted is a raw upload this chart may delete.
 *
 * Kept as the narrower second gate rather than merged into
 * `submittedCoverKeysAreOwn`, which every save now passes through first: that one
 * decides whether a key may be **saved**, this one decides whether it may be
 * **deleted** once the optimized copy supersedes it. Nothing that reaches here can
 * fail it today — the shape is the same — so it is a floor under a rule that lives
 * three functions away, not a check that fires.
 */
function isOwnRawUpload(key: string | null, chartId: string): boolean {
  return key !== null && isChartsOwnKey(key, chartId);
}

const FOREIGN_COVER_ERROR = "That cover photo does not belong to this chart";

/**
 * Whether the cover keys a save submitted are this chart's to name.
 *
 * `chartFormSchema` accepts any well-formed `covers/…` key and action ids are
 * global, so without this a hand-made save could point one chart's row at
 * another chart's live cover — which the supersede rule below then deletes.
 *
 * Two halves, because the owner segment alone only closes one of them:
 * a key naming another chart *by id* is refused outright, and `unsaved` — the
 * prefix every cover the form uploads lands on, since `CoverImageUpload` is
 * never handed a chart id — is refused when another chart's row already names
 * it. Refusing `unsaved` wholesale is not an option: it would leak the raw
 * upload of every replaced cover.
 */
async function submittedCoverKeysAreOwn(
  submitted: { coverImageUrl: string | null; coverThumbnailUrl: string | null },
  chartId: string | null,
): Promise<boolean> {
  const keys = [submitted.coverImageUrl, submitted.coverThumbnailUrl].filter((key): key is string =>
    Boolean(key),
  );
  if (keys.length === 0) return true;

  if (!keys.every((key) => isChartsOwnKey(key, chartId))) return false;

  const claimedElsewhere = await prisma.chart.findFirst({
    where: {
      OR: [{ coverImageUrl: { in: keys } }, { coverThumbnailUrl: { in: keys } }],
      ...(chartId ? { NOT: { id: chartId } } : {}),
    },
    select: { id: true },
  });
  return !claimedElsewhere;
}

/**
 * Optimizes whatever cover the form submitted, then removes every object the chart
 * has stopped naming — the raw upload the optimized copy replaced, and any previous
 * cover and thumbnail. One rule covers replacing a cover, removing one, and a failed
 * optimization: **an old key is superseded only once the row has stopped naming it.**
 * The one object left behind is a replaced cover's thumbnail when the new cover cannot be shrunk.
 */
async function applyCoverOptimization(
  chartId: string,
  submitted: { coverImageUrl: string | null; coverThumbnailUrl: string | null },
  previousKeys: (string | null)[],
): Promise<string | undefined> {
  const optimized = submitted.coverImageUrl
    ? await optimizeCoverImage(chartId, submitted.coverImageUrl)
    : null;

  const candidates = [
    ...previousKeys,
    isOwnRawUpload(submitted.coverImageUrl, chartId) ? submitted.coverImageUrl : null,
  ];

  // Either the row now names the optimized pair, or optimization did not happen — no cover, or
  // it failed — and what the form sent is kept, the replaced cover's thumbnail included.
  let namedKeys = optimized?.ok
    ? [optimized.coverKey, optimized.thumbnailKey]
    : [submitted.coverImageUrl, submitted.coverThumbnailUrl];
  // The exception: another save rewrote the row meanwhile, possibly back to a previous
  // cover, so what may go is a question for the row and not for this save.
  if (optimized && !optimized.ok && optimized.reason === COVER_NO_LONGER_CURRENT) {
    try {
      const row = await prisma.chart.findUnique({
        where: { id: chartId },
        select: { coverImageUrl: true, coverThumbnailUrl: true },
      });
      namedKeys = row ? [row.coverImageUrl, row.coverThumbnailUrl] : [];
    } catch (error) {
      console.error(
        "Cover cleanup skipped, the chart could not be read again:",
        chartId,
        candidates.filter(Boolean),
        error,
      );
      return COVER_WARNING;
    }
  }

  const stillNamed = new Set(namedKeys.filter((key): key is string => Boolean(key)));
  await discardStoredObjects(
    candidates.map((key) => (key && !stillNamed.has(key) ? key : null)),
    `chart ${chartId}`,
  );

  return optimized && !optimized.ok ? COVER_WARNING : undefined;
}

export async function createChart(formData: NewChartInput) {
  const user = await requireAuth();

  try {
    const validated = newChartSchema.parse(formData);
    if (!(await submittedCoverKeysAreOwn(validated.chart, null))) {
      return { success: false as const, error: FOREIGN_COVER_ERROR };
    }
    // Before the transaction: it asks storage about every file, and a database
    // connection must not be held open while it does.
    const checked = await verifyNewChartFiles(validated.chart.fileKeys);
    if (!checked.success) {
      return { success: false as const, error: checked.error };
    }

    const created = await prisma.$transaction(async (tx) => {
      return createChartAndProject(tx, validated, checked.files, user.id);
    });

    const coverWarning = await applyCoverOptimization(created.id, validated.chart, []);

    refreshAfterCreate(validated);
    return { success: true as const, chartId: created.id, warning: coverWarning };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    if (error instanceof FabricAlreadyLinkedError || error instanceof CannotShareError) {
      return { success: false as const, error: error.message };
    }
    console.error("createChart error:", error);
    return { success: false as const, error: "Failed to create chart" };
  }
}

/**
 * Creates a chart with project and batch supply records in a single $transaction.
 *
 * Combines chart+project creation (via shared helper) with bulk supply junction
 * inserts across all three tables: ProjectThread, ProjectBead, ProjectSpecialty.
 * Nothing is persisted until this atomic $transaction succeeds.
 */
export async function createChartWithSupplies(
  formData: NewChartInput,
  supplyPayload: BatchSupplyInput,
) {
  const user = await requireAuth();

  try {
    const validated = newChartSchema.parse(formData);
    const supplies = batchSupplySchema.parse(supplyPayload);
    if (!(await submittedCoverKeysAreOwn(validated.chart, null))) {
      return { success: false as const, error: FOREIGN_COVER_ERROR };
    }
    // Before the transaction: it asks storage about every file, and a database
    // connection must not be held open while it does.
    const checked = await verifyNewChartFiles(validated.chart.fileKeys);
    if (!checked.success) {
      return { success: false as const, error: checked.error };
    }

    const created = await prisma.$transaction(async (tx) => {
      const result = await createChartAndProject(tx, validated, checked.files, user.id);

      // Batch insert supply junction records
      if (!result.project) {
        throw new Error("Project creation failed");
      }
      const projectId = result.project.id;

      if (supplies.threads.length > 0) {
        await tx.projectThread.createMany({
          data: supplies.threads.map((t) => ({
            projectId,
            threadId: t.supplyId,
            stitchCount: t.stitchCount,
            quantityRequired: t.need,
            quantityAcquired: t.have,
            isNeedOverridden: t.isNeedOverridden,
          })),
          skipDuplicates: true,
        });
      }

      if (supplies.beads.length > 0) {
        await tx.projectBead.createMany({
          data: supplies.beads.map((b) => ({
            projectId,
            beadId: b.supplyId,
            quantityRequired: b.need,
            quantityAcquired: b.have,
          })),
          skipDuplicates: true,
        });
      }

      if (supplies.specialty.length > 0) {
        await tx.projectSpecialty.createMany({
          data: supplies.specialty.map((s) => ({
            projectId,
            specialtyItemId: s.supplyId,
            quantityRequired: s.need,
            quantityAcquired: s.have,
          })),
          skipDuplicates: true,
        });
      }

      return result;
    });

    const coverWarning = await applyCoverOptimization(created.id, validated.chart, []);

    refreshAfterCreate(validated);
    return { success: true as const, chartId: created.id, warning: coverWarning };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    if (error instanceof FabricAlreadyLinkedError || error instanceof CannotShareError) {
      return { success: false as const, error: error.message };
    }
    console.error("createChartWithSupplies error:", error);
    return { success: false as const, error: "Failed to create chart" };
  }
}

export async function updateChart(chartId: string, formData: ChartFormInput) {
  const user = await requireAuth();

  try {
    // Verify ownership and fetch current cover data for change detection and R2 cleanup
    const existing = await prisma.chart.findUnique({
      where: { id: chartId },
      select: {
        coverImageUrl: true,
        coverThumbnailUrl: true,
        project: { select: { id: true, userId: true } },
      },
    });
    if (!existing?.project || existing.project.userId !== user.id) {
      return { success: false as const, error: "Chart not found" };
    }

    const validated = chartFormSchema.parse(formData);
    const { chart, project } = validated;
    if (!(await submittedCoverKeysAreOwn(chart, chartId))) {
      return { success: false as const, error: FOREIGN_COVER_ERROR };
    }

    const existingProjectId = existing.project.id;
    const coverChanged = chart.coverImageUrl !== existing.coverImageUrl;

    await writeThenRecalculate(existingProjectId, async (tx) => {
      // Read once the project is held: it may have joined since the edit page opened
      if (chart.isFormalKit) {
        const saved = await tx.project.findUnique({
          where: { id: existingProjectId },
          select: { groupId: true },
        });
        if (saved?.groupId) throw new CannotShareError(KIT_CANNOT_SHARE);
      }

      await tx.chart.update({
        where: { id: chartId },
        data: {
          name: chart.name,
          designerId: chart.designerId,
          seriesId: chart.seriesId,
          coverImageUrl: chart.coverImageUrl,
          // Never the form's own: it goes on holding a replaced cover's thumbnail. Shrinking the
          // new cover writes the right one; until then a list falls back to the cover itself.
          ...(coverChanged && { coverThumbnailUrl: null }),
          stitchCount: chart.stitchCount,
          stitchCountApproximate: isApproximateCount(chart),
          stitchesWide: chart.stitchesWide,
          stitchesHigh: chart.stitchesHigh,
          genres: {
            set: chart.genreIds.map((id) => ({ id })),
          },
          isPaperChart: chart.isPaperChart,
          isFormalKit: chart.isFormalKit,
          isSAL: chart.isSAL,
          kitColorCount: chart.kitColorCount,
          notes: chart.notes,
          project: {
            update: {
              status: project.status,
              storageLocationId: project.storageLocationId,
              stitchingAppId: project.stitchingAppId,
              needsOnionSkinning: project.needsOnionSkinning,
              startDate: project.startDate ? parseCalendarDate(project.startDate) : null,
              finishDate: project.finishDate ? parseCalendarDate(project.finishDate) : null,
              ffoDate: project.ffoDate ? parseCalendarDate(project.ffoDate) : null,
              wantToStartNext: project.wantToStartNext,
              preferredStartSeason: project.preferredStartSeason,
              startingStitches: project.startingStitches,
              strandCount: project.strandCount,
              overCount: project.overCount,
              wastePercent: project.wastePercent,
              plannedFabricCount: project.plannedFabricCount,
              partsExpected: project.partsExpected,
            },
          },
        },
        select: { id: true },
      });

      // Left out (the edit screen has no fabric picker), the project keeps its fabric.
      const currentFabric = await tx.fabric.findUnique({
        where: { linkedProjectId: existingProjectId },
      });
      const fabricSent = project.fabricId !== undefined;

      // Unlink old fabric if changed
      if (fabricSent && currentFabric && currentFabric.id !== project.fabricId) {
        await tx.fabric.update({
          where: { id: currentFabric.id },
          data: { linkedProjectId: null },
        });
      }

      // Link new fabric if provided and different from current
      if (project.fabricId && project.fabricId !== currentFabric?.id) {
        await assertFabricCanLink(tx, project.fabricId, user.id, existingProjectId);
        await tx.fabric.update({
          where: { id: project.fabricId },
          data: { linkedProjectId: existingProjectId },
        });
      }

      const fabricChanged = fabricSent && (currentFabric?.id ?? null) !== project.fabricId;
      const settingSent = [
        project.strandCount,
        project.overCount,
        project.wastePercent,
        project.plannedFabricCount,
      ].some((setting) => setting !== undefined);
      if (fabricChanged || settingSent) {
        await reworkCalculatedNeeds(tx, existingProjectId);
      }
    });

    // Optimize and clean up when the cover changed — replaced with a new image, or
    // taken off the chart entirely.
    let coverWarning: string | undefined;
    if (coverChanged) {
      coverWarning = await applyCoverOptimization(chartId, chart, [
        existing.coverImageUrl,
        existing.coverThumbnailUrl,
      ]);
    }

    revalidatePath("/charts");
    revalidatePath(`/charts/${chartId}`);
    revalidatePath("/series");
    revalidatePath("/fabric");
    revalidatePath("/shopping");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const, warning: coverWarning };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    if (error instanceof FabricAlreadyLinkedError || error instanceof CannotShareError) {
      return { success: false as const, error: error.message };
    }
    console.error("updateChart error:", error);
    return { success: false as const, error: "Failed to update chart" };
  }
}

export async function deleteChart(chartId: string) {
  const user = await requireAuth();

  try {
    // Verify ownership, and read every object key the chart owns while the rows
    // that hold them still exist: the cascade takes `ChartFile` and `StitchSession`
    // with it, and nothing else in the app can name a deleted chart's storage.
    const existing = await prisma.chart.findUnique({
      where: { id: chartId },
      select: {
        coverImageUrl: true,
        coverThumbnailUrl: true,
        files: { select: { url: true } },
        // `Project.finishPhotoUrl` is the one storage column left out: nothing in
        // the app writes it today. Wiring it up means adding it here, or deleting
        // a chart will orphan the photo (maintenance ledger, 2026-08-17).
        project: {
          select: {
            id: true,
            userId: true,
            sessions: { select: { photoKey: true } },
            parts: { select: { pictureKey: true, thumbnailKey: true } },
          },
        },
      },
    });
    if (!existing?.project || existing.project.userId !== user.id) {
      return { success: false as const, error: "Chart not found" };
    }

    const storedKeys = [
      existing.coverImageUrl,
      existing.coverThumbnailUrl,
      ...existing.files.map((file) => file.url),
      ...existing.project.sessions.map((session) => session.photoKey),
      ...existing.project.parts.flatMap((part) => [part.pictureKey, part.thumbnailKey]),
    ].filter((key): key is string => Boolean(key));

    const projectId = existing.project.id;
    const sharedProjectsId = await prisma.$transaction(async (tx) => {
      await holdProject(tx, projectId);
      const held = await tx.project.findUnique({
        where: { id: projectId },
        select: { groupId: true },
      });
      const groupId = held?.groupId ?? null;
      const deleteRow = () => tx.chart.delete({ where: { id: chartId } });
      if (groupId) {
        await deletingOne(tx, user.id, { sharedProjectsId: groupId, projectId }, deleteRow);
      } else await deleteRow();
      return groupId;
    });

    // Rows first, objects second — matching `deleteChartFile`: a failure here
    // leaves an orphan, the residue this app tolerates, rather than a record
    // pointing at an object that is already gone.
    if (storedKeys.length > 0) {
      await discardStoredObjects(storedKeys, `chart ${chartId}`);
    }

    revalidatePath("/charts");
    if (sharedProjectsId) revalidatePath(sharedProjectsPath(sharedProjectsId));
    revalidateTag("stats", { expire: 0 });
    return { success: true as const };
  } catch (error) {
    console.error("deleteChart error:", error);
    return { success: false as const, error: "Failed to delete chart" };
  }
}

export async function updateChartStatus(chartId: string, status: string) {
  const user = await requireAuth();

  try {
    const validatedStatus = z.enum(PROJECT_STATUSES as [string, ...string[]]).parse(status);

    // Scope update to owned projects only
    const project = await prisma.project.findUnique({
      where: { chartId },
      select: { userId: true },
    });
    if (!project || project.userId !== user.id) {
      return { success: false as const, error: "Chart not found" };
    }

    await prisma.project.update({
      where: { chartId },
      data: { status: validatedStatus as (typeof PROJECT_STATUSES)[number] },
    });

    revalidatePath(`/charts/${chartId}`);
    revalidateTag("stats", { expire: 0 });
    return { success: true as const };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: "Invalid status value" };
    }
    console.error("updateChartStatus error:", error);
    return {
      success: false as const,
      error: "Failed to update chart status",
    };
  }
}

/** Marks a chart "Want to start next", or clears the mark, without touching anything else on it. */
export async function setWantToStartNext(chartId: string, want: boolean) {
  const user = await requireAuth();

  try {
    const wantToStartNext = z.boolean().parse(want);

    const project = await prisma.project.findUnique({
      where: { chartId },
      select: { userId: true },
    });
    if (!project || project.userId !== user.id) {
      return { success: false as const, error: "Chart not found" };
    }

    await prisma.project.update({ where: { chartId }, data: { wantToStartNext } });

    revalidatePath("/");
    revalidatePath("/charts");
    revalidatePath(`/charts/${chartId}`);
    return { success: true as const };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: "Invalid value" };
    }
    console.error("setWantToStartNext error:", error);
    return { success: false as const, error: "Failed to update chart" };
  }
}

/** Marks a chart "Kit up first", or clears the mark, without touching anything else on it. */
export async function setKitUpFirst(chartId: string, want: boolean) {
  const user = await requireAuth();

  try {
    const kitUpFirst = z.boolean().parse(want);

    const project = await prisma.project.findUnique({
      where: { chartId },
      select: { userId: true },
    });
    if (!project || project.userId !== user.id) {
      return { success: false as const, error: "Chart not found" };
    }

    await prisma.project.update({ where: { chartId }, data: { kitUpFirst } });

    revalidatePath("/");
    revalidatePath("/charts");
    revalidatePath(`/charts/${chartId}`);
    revalidatePath("/shopping");
    return { success: true as const };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: "Invalid value" };
    }
    console.error("setKitUpFirst error:", error);
    return { success: false as const, error: "Failed to update chart" };
  }
}

export async function getChart(chartId: string) {
  const user = await requireAuth();

  const chart = await prisma.chart.findUnique({
    where: { id: chartId },
    include: {
      project: {
        include: {
          storageLocation: { select: { id: true, name: true } },
          stitchingApp: { select: { id: true, name: true } },
          fabric: { include: { brand: true } },
          parts: {
            orderBy: PARTS_ORDER,
            select: {
              ...PART_FIGURES_SELECT,
              pictureKey: true,
              thumbnailKey: true,
              threads: { select: { projectThreadId: true, stitchCount: true } },
              beads: { select: { projectBeadId: true } },
              specialty: { select: { projectSpecialtyId: true } },
            },
          },
        },
      },
      designer: true,
      series: { select: { id: true, name: true, totalCount: true } },
      genres: true,
      files: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          url: true,
          filename: true,
          mimeType: true,
          fileSize: true,
          label: true,
          notes: true,
          createdAt: true,
          partId: true,
        },
      },
    },
  });
  // Only return charts owned by the current user
  if (!chart || !chart.project || chart.project.userId !== user.id) {
    return null;
  }
  const { project } = chart;
  const withFigures = await loadPartFigures(user.id, [project]);
  const parts = withFigures(project.parts).map(({ threads, beads, specialty, ...part }) => ({
    ...part,
    colourIds: [
      ...threads.map((tick) => tick.projectThreadId),
      ...beads.map((tick) => tick.projectBeadId),
      ...specialty.map((tick) => tick.projectSpecialtyId),
    ],
    colourStitches: Object.fromEntries(
      threads.flatMap(({ projectThreadId, stitchCount }) =>
        stitchCount === null ? [] : [[projectThreadId, stitchCount]],
      ),
    ),
  }));
  return { ...chart, project: { ...project, parts } };
}

export async function getCharts() {
  const user = await requireAuth();

  return await prisma.chart.findMany({
    where: { project: { userId: user.id } },
    include: {
      project: {
        include: {
          storageLocation: { select: { id: true, name: true } },
          stitchingApp: { select: { id: true, name: true } },
          fabric: { include: { brand: true } },
        },
      },
      designer: true,
      genres: true,
    },
    orderBy: { dateAdded: "desc" },
  });
}

/**
 * Every chart the gallery draws, each with the kitting figures its card shows.
 *
 * The supply figures arrive as one group row per project per junction rather than as the
 * junction rows themselves: a card needs four dots and three counts, and reading every
 * `quantityRequired`/`quantityAcquired` row to derive them put the whole supply table on the
 * wire — and then in the payload sent to the browser — on both `/` and `/charts`.
 */
export async function getChartsForGallery() {
  const user = await requireAuth();

  const project = { userId: user.id } satisfies Prisma.ProjectWhereInput;

  const [charts, supplies] = await Promise.all([
    prisma.chart.findMany({
      where: { project },
      include: {
        project: {
          select: {
            id: true,
            status: true,
            wantToStartNext: true,
            kitUpFirst: true,
            stitchesCompleted: true,
            startDate: true,
            finishDate: true,
            ffoDate: true,
            fabric: { select: { id: true } },
            group: { select: { name: true } },
            partsExpected: true,
            parts: { select: PARTS_OUT_SELECT },
            _count: { select: FINISHED_PARTS_COUNT },
          },
        },
        designer: true,
        genres: true,
        series: { select: { id: true, name: true } },
        _count: { select: { files: true } },
      },
      orderBy: { dateAdded: "desc" },
    }),
    summariseProjectSupplies(project),
  ]);

  return charts.map((chart) => ({
    ...chart,
    project: chart.project
      ? {
          ...chart.project,
          supplies: supplies.get(chart.project.id) ?? EMPTY_PROJECT_SUPPLIES,
        }
      : null,
  }));
}

export async function updateProjectSettings(chartId: string, formData: UpdateProjectSettingsInput) {
  const user = await requireAuth();

  try {
    const validated = updateProjectSettingsSchema.parse(formData);

    const project = await prisma.project.findUnique({
      where: { chartId },
      select: { id: true, userId: true },
    });
    if (!project || project.userId !== user.id) {
      return { success: false as const, error: "Project not found" };
    }

    await prisma.$transaction(async (tx) => {
      await tx.project.update({
        where: { chartId },
        data: validated,
      });
      await reworkCalculatedNeeds(tx, project.id);
    });

    revalidatePath("/charts");
    revalidatePath(`/charts/${chartId}`);
    revalidatePath("/shopping");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    console.error("updateProjectSettings error:", error);
    return { success: false as const, error: "Failed to update project settings" };
  }
}
