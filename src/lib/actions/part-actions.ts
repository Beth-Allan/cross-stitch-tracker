"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { ColoursChangedError, changeColours } from "@/lib/actions/part-colours";
import { holdProject, writeThenRecalculate } from "@/lib/actions/project-progress";
import { reworkChangedPartSums } from "@/lib/actions/thread-need-rework";
import { PartPictureError, withPartPicture } from "@/lib/actions/storage/part-picture";
import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { discardStoredObjects } from "@/lib/r2";
import { firstValidationMessage, isNoMatchingRowError } from "@/lib/utils/action-errors";
import {
  latestCalendarDateAnywhere,
  parseCalendarDate,
  toCalendarDate,
} from "@/lib/utils/calendar-date";
import {
  countedPartsSum,
  hasDimensions,
  PART_SIZE_SELECT,
  PROJECT_PARTS_SELECT,
} from "@/lib/utils/size-category";
import {
  addPartSchema,
  addPartsSchema,
  changePartColoursSchema,
  changePartPictureSchema,
  finishPartSchema,
  finishPartsSchema,
  finishProjectSchema,
  giveFilesToPartsSchema,
  givePartFilesSchema,
  movePartSchema,
  partIdSchema,
  seenCountsSchema,
  updatePartSchema,
  type AddPartInput,
  type AddPartsInput,
  type ChangePartColoursInput,
  type ChangePartPictureInput,
  type FinishPartInput,
  type FinishPartsInput,
  type FinishProjectInput,
  type GiveFilesToPartsInput,
  type GivePartFilesInput,
  type MovePartInput,
  type SeenCountsInput,
  type UpdatePartInput,
} from "@/lib/validations/part";

const PROJECT_NOT_FOUND = "Project not found";
const PART_NOT_FOUND = "Part not found";
const PLACE_NOT_FOUND = "That place is gone. Reload the page and pick again.";
const PARTS_CHANGED = "The parts have changed. Reload the page and pick again.";
const FILES_CHANGED = "A file has gone. Reload the page and pick again.";
const PROJECT_CHANGED = "This project has changed. Reload the page and look again.";
const COUNTS_CHANGED = "These numbers have changed. Reload the page and look again.";
const FINISH_IN_FUTURE = "Finish date cannot be in the future";
const NEEDS_DIMENSIONS = "Add the chart's width × height first";

type NewPart = Omit<z.output<typeof addPartSchema>, "fileIds" | "colourIds"> | { name: string };

function refreshProject(chartId: string) {
  revalidatePath(`/charts/${chartId}`);
  // A part's colours and their stitches decide what is still to buy
  revalidatePath("/shopping");
  revalidateTag("stats", { expire: 0 });
}

function failure(action: string, error: unknown, message: string) {
  if (error instanceof z.ZodError) {
    return { success: false as const, error: firstValidationMessage(error) };
  }
  if (error instanceof PartsChangedError) {
    return { success: false as const, error: PARTS_CHANGED };
  }
  if (error instanceof FilesChangedError) {
    return { success: false as const, error: FILES_CHANGED };
  }
  if (
    error instanceof PartPictureError ||
    error instanceof ColoursChangedError ||
    error instanceof CountsRefusedError
  ) {
    return { success: false as const, error: error.message };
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

/** Thrown inside the transaction, so whatever it had already written is taken back. */
class PartsChangedError extends Error {}
class FilesChangedError extends Error {}
/** The message is one to show her. */
class CountsRefusedError extends Error {}

/** Puts parts after any already there, and answers with the first one's place. */
async function appendParts(tx: Prisma.TransactionClient, projectId: string, parts: NewPart[]) {
  await holdProject(tx, projectId);
  const { _max } = await tx.projectPart.aggregate({
    where: { projectId },
    _max: { sortOrder: true },
  });
  const first = (_max.sortOrder ?? -1) + 1;
  await tx.projectPart.createMany({
    data: parts.map((part, index) => ({ projectId, ...part, sortOrder: first + index })),
  });
  return first;
}

/**
 * Gives a part files that are already on its chart, taking each from whichever part had it. The
 * database lets a file name any chart's part, so the chart is matched here: when one file is not on
 * it, or is gone, none is given.
 */
async function giveFiles(
  tx: Prisma.TransactionClient,
  { chartId, partId, fileIds }: { chartId: string; partId: string; fileIds: string[] },
) {
  const wanted = [...new Set(fileIds)];
  if (wanted.length === 0) return;
  const given = await tx.chartFile.updateMany({
    where: { id: { in: wanted }, chartId },
    data: { partId },
  });
  if (given.count !== wanted.length) throw new FilesChangedError();
}

/** Adds several parts by name, after any already there. */
export async function addParts(projectId: string, input: AddPartsInput) {
  const user = await requireAuth();

  try {
    const id = partIdSchema.parse(projectId);
    const { names } = addPartsSchema.parse(input);

    const project = await findOwnProject(user.id, id);
    if (!project) return { success: false as const, error: PROJECT_NOT_FOUND };

    await prisma.$transaction((tx) =>
      appendParts(
        tx,
        id,
        names.map((name) => ({ name })),
      ),
    );

    refreshProject(project.chartId);
    return { success: true as const };
  } catch (error) {
    return failure("addParts", error, "Failed to add parts");
  }
}

/** Adds one part, with its size, files and colours when she has them, after any already there. */
export async function addPart(projectId: string, input: AddPartInput) {
  const user = await requireAuth();

  try {
    const id = partIdSchema.parse(projectId);
    const { fileIds, colourIds, ...part } = addPartSchema.parse(input);

    const project = await findOwnProject(user.id, id);
    if (!project) return { success: false as const, error: PROJECT_NOT_FOUND };

    await prisma.$transaction(async (tx) => {
      const sortOrder = await appendParts(tx, id, [part]);
      if (fileIds.length === 0 && colourIds.length === 0) return;
      const added = await tx.projectPart.findFirstOrThrow({
        where: { projectId: id, sortOrder },
        select: { id: true },
      });
      await giveFiles(tx, { chartId: project.chartId, partId: added.id, fileIds });
      await changeColours(tx, { projectId: id, partId: added.id, colourIds });
    });

    refreshProject(project.chartId);
    return { success: true as const };
  } catch (error) {
    return failure("addPart", error, "Failed to add part");
  }
}

/** Saves what she changed of a part: its name and size, files and colours given or taken away, its picture. */
export async function updatePart(projectId: string, partId: string, input: UpdatePartInput) {
  const user = await requireAuth();

  try {
    const where = { id: partIdSchema.parse(partId), projectId: partIdSchema.parse(projectId) };
    const { fileIds, takenFileIds, colourIds, untickedColourIds, stitches, pictureKey, ...part } =
      updatePartSchema.parse(input);

    const project = await findOwnPartsProject(user.id, where.projectId, where.id);
    if (!project) return { success: false as const, error: PART_NOT_FOUND };

    await withPartPicture(where.id, pictureKey, (setPicture) =>
      writeThenRecalculate(where.projectId, async (tx) => {
        await tx.projectPart.update({ where, data: part });
        await setPicture(tx);
        if (takenFileIds.length > 0) {
          await tx.chartFile.updateMany({
            where: { id: { in: takenFileIds }, chartId: project.chartId, partId: where.id },
            data: { partId: null },
          });
        }
        await giveFiles(tx, { chartId: project.chartId, partId: where.id, fileIds });
        await changeColours(tx, {
          projectId: where.projectId,
          partId: where.id,
          colourIds,
          untickedColourIds,
          stitches,
        });
      }),
    );

    refreshProject(project.chartId);
    return { success: true as const };
  } catch (error) {
    return failure("updatePart", error, "Failed to save part");
  }
}

/** Which of the project's colours a part uses, and their stitches in it. */
export async function changePartColours(
  projectId: string,
  partId: string,
  input: ChangePartColoursInput,
) {
  const user = await requireAuth();

  try {
    const where = { id: partIdSchema.parse(partId), projectId: partIdSchema.parse(projectId) };
    const change = changePartColoursSchema.parse(input);

    const project = await findOwnPartsProject(user.id, where.projectId, where.id);
    if (!project) return { success: false as const, error: PART_NOT_FOUND };

    await prisma.$transaction(async (tx) => {
      // Held so that two saves at once cannot each work the skeins out without the other's stitches
      await holdProject(tx, where.projectId);
      await changeColours(tx, { projectId: where.projectId, partId: where.id, ...change });
    });

    refreshProject(project.chartId);
    return { success: true as const };
  } catch (error) {
    return failure("changePartColours", error, "Failed to save the colours");
  }
}

/** Gives a part the picture she just uploaded, in place of any it has. */
export async function changePartPicture(
  projectId: string,
  partId: string,
  input: ChangePartPictureInput,
) {
  const user = await requireAuth();

  try {
    const where = { id: partIdSchema.parse(partId), projectId: partIdSchema.parse(projectId) };
    const { pictureKey } = changePartPictureSchema.parse(input);

    const project = await findOwnPartsProject(user.id, where.projectId, where.id);
    if (!project) return { success: false as const, error: PART_NOT_FOUND };

    await withPartPicture(where.id, pictureKey, (setPicture) =>
      prisma.$transaction(async (tx) => {
        await holdProject(tx, where.projectId);
        await setPicture(tx);
      }),
    );

    refreshProject(project.chartId);
    return { success: true as const };
  } catch (error) {
    return failure("changePartPicture", error, "Failed to save the picture");
  }
}

/** Gives a part files that are already on its chart, and moves any that were another part's. */
export async function givePartFiles(projectId: string, partId: string, input: GivePartFilesInput) {
  const user = await requireAuth();

  try {
    const where = { id: partIdSchema.parse(partId), projectId: partIdSchema.parse(projectId) };
    const { fileIds } = givePartFilesSchema.parse(input);

    const project = await findOwnPartsProject(user.id, where.projectId, where.id);
    if (!project) return { success: false as const, error: PART_NOT_FOUND };

    await prisma.$transaction((tx) =>
      giveFiles(tx, { chartId: project.chartId, partId: where.id, fileIds }),
    );

    refreshProject(project.chartId);
    return { success: true as const };
  } catch (error) {
    return failure("givePartFiles", error, "Failed to give the file to the part");
  }
}

/**
 * Gives several parts files that are already on the chart, all in one save. When a part or a file is
 * gone, or is another project's, none is given.
 */
export async function giveFilesToParts(projectId: string, input: GiveFilesToPartsInput) {
  const user = await requireAuth();

  try {
    const id = partIdSchema.parse(projectId);
    const { gifts } = giveFilesToPartsSchema.parse(input);

    const project = await findOwnProject(user.id, id);
    if (!project) return { success: false as const, error: PROJECT_NOT_FOUND };

    const filesByPart = new Map<string, string[]>();
    for (const { partId, fileId } of gifts) {
      filesByPart.set(partId, [...(filesByPart.get(partId) ?? []), fileId]);
    }

    await prisma.$transaction(async (tx) => {
      const found = await tx.projectPart.count({
        where: { projectId: id, id: { in: [...filesByPart.keys()] } },
      });
      if (found !== filesByPart.size) throw new PartsChangedError();
      for (const [partId, fileIds] of filesByPart) {
        await giveFiles(tx, { chartId: project.chartId, partId, fileIds });
      }
    });

    refreshProject(project.chartId);
    return { success: true as const };
  } catch (error) {
    return failure("giveFilesToParts", error, "Failed to give the files to their parts");
  }
}

/**
 * Moves a part straight after another one, or to the front. The place is named by the part before it,
 * never by a number, so a list that has changed since the page loaded cannot send it somewhere else.
 */
export async function movePart(projectId: string, partId: string, input: MovePartInput) {
  const user = await requireAuth();

  try {
    const where = { id: partIdSchema.parse(partId), projectId: partIdSchema.parse(projectId) };
    const { afterPartId } = movePartSchema.parse(input);

    const project = await findOwnPartsProject(user.id, where.projectId, where.id);
    if (!project) return { success: false as const, error: PART_NOT_FOUND };

    const moved = await prisma.$transaction(async (tx) => {
      await holdProject(tx, where.projectId);

      if (afterPartId === null) {
        const { _min } = await tx.projectPart.aggregate({
          where: { projectId: where.projectId },
          _min: { sortOrder: true },
        });
        await tx.projectPart.update({ where, data: { sortOrder: (_min.sortOrder ?? 0) - 1 } });
        return true;
      }

      const before = await tx.projectPart.findUnique({
        where: { id: afterPartId, projectId: where.projectId },
        select: { id: true, sortOrder: true, createdAt: true },
      });
      if (!before) return false;

      // Two parts can share a number, so "after" is decided as the page orders them, and the gap is
      // two wide so that one sharing it still ends up past the moved part
      const { id, sortOrder, createdAt } = before;
      await tx.projectPart.updateMany({
        where: {
          projectId: where.projectId,
          OR: [
            { sortOrder: { gt: sortOrder } },
            { sortOrder, createdAt: { gt: createdAt } },
            { sortOrder, createdAt, id: { gt: id } },
          ],
        },
        data: { sortOrder: { increment: 2 } },
      });
      await tx.projectPart.update({ where, data: { sortOrder: sortOrder + 1 } });
      return true;
    });
    if (!moved) return { success: false as const, error: PLACE_NOT_FOUND };

    refreshProject(project.chartId);
    return { success: true as const };
  } catch (error) {
    return failure("movePart", error, "Failed to move part");
  }
}

/** Refuses only a day no place on Earth has reached: the server cannot know where she is. */
function isInFuture(finishDate: string | null) {
  return finishDate !== null && finishDate > latestCalendarDateAnywhere();
}

const finishDateToSave = (finishDate: string | null) =>
  finishDate === null ? null : parseCalendarDate(finishDate);

/**
 * What to offer once every part she expects is finished: the project's own finish, on the latest day
 * its parts give, or the date the project already has when they give none, so that yes never wipes it.
 * Null while a part is unfinished or still to come, and on a project already done.
 */
async function offerToFinishProject(tx: Prisma.TransactionClient, projectId: string) {
  const project = await tx.project.findUnique({
    where: { id: projectId },
    select: {
      status: true,
      finishDate: true,
      partsExpected: true,
      parts: { select: { finishedAt: true, finishDate: true } },
    },
  });
  if (!project || project.status === "FINISHED" || project.status === "FFO") return null;

  const { parts, partsExpected } = project;
  if (parts.length < (partsExpected ?? 0)) return null;
  if (parts.some(({ finishedAt }) => finishedAt === null)) return null;

  const [latest = project.finishDate] = parts
    .flatMap(({ finishDate }) => finishDate ?? [])
    .sort((a, b) => b.getTime() - a.getTime());
  return { finishDate: latest ? toCalendarDate(latest) : null };
}

/**
 * Marks a part finished, with the day or without, and with her photo of it when she adds one. Asked
 * to change the date of one already finished, it changes the day alone, so the moment she first
 * marked it still orders the finishes that have none, and offers nothing: only a finish can be the
 * last one. When another tab has finished the part since, or undone it, nothing changes: its own
 * date would be replaced unseen, or its finish brought back.
 */
export async function finishPart(projectId: string, partId: string, input: FinishPartInput) {
  const user = await requireAuth();

  try {
    const where = { id: partIdSchema.parse(partId), projectId: partIdSchema.parse(projectId) };
    const { finishDate, pictureKey, changesDate } = finishPartSchema.parse(input);
    if (isInFuture(finishDate)) return { success: false as const, error: FINISH_IN_FUTURE };

    const project = await findOwnPartsProject(user.id, where.projectId, where.id);
    if (!project) return { success: false as const, error: PART_NOT_FOUND };

    const { result: projectOffer } = await withPartPicture(where.id, pictureKey, (setPicture) =>
      writeThenRecalculate(where.projectId, async (tx) => {
        const saved = await tx.projectPart.updateMany({
          where: { ...where, finishedAt: changesDate ? { not: null } : null },
          data: {
            finishDate: finishDateToSave(finishDate),
            ...(!changesDate && { finishedAt: new Date() }),
          },
        });
        if (saved.count === 0) throw new PartsChangedError();
        await setPicture(tx);
        return changesDate ? null : offerToFinishProject(tx, where.projectId);
      }),
    );

    refreshProject(project.chartId);
    return { success: true as const, projectOffer };
  } catch (error) {
    return failure("finishPart", error, "Failed to mark the part finished");
  }
}

/**
 * Marks several unfinished parts finished, all on one day or on none. When one of them is gone, or
 * was finished in another tab since, none is changed: its own date would be replaced unseen.
 */
export async function finishParts(projectId: string, input: FinishPartsInput) {
  const user = await requireAuth();

  try {
    const id = partIdSchema.parse(projectId);
    const { partIds, finishDate } = finishPartsSchema.parse(input);
    if (isInFuture(finishDate)) return { success: false as const, error: FINISH_IN_FUTURE };

    const project = await findOwnProject(user.id, id);
    if (!project) return { success: false as const, error: PROJECT_NOT_FOUND };

    const wanted = [...new Set(partIds)];
    const { result: projectOffer } = await writeThenRecalculate(id, async (tx) => {
      const marked = await tx.projectPart.updateMany({
        where: { projectId: id, id: { in: wanted }, finishedAt: null },
        data: { finishedAt: new Date(), finishDate: finishDateToSave(finishDate) },
      });
      if (marked.count !== wanted.length) throw new PartsChangedError();
      return offerToFinishProject(tx, id);
    });

    refreshProject(project.chartId);
    return { success: true as const, projectOffer };
  } catch (error) {
    return failure("finishParts", error, "Failed to mark the parts finished");
  }
}

/**
 * Marks the project itself finished, once she has said yes to the offer. An offer left open while
 * the project moved on elsewhere is refused, so it never takes an FFO back or replaces its date.
 */
export async function finishProject(projectId: string, input: FinishProjectInput) {
  const user = await requireAuth();

  try {
    const id = partIdSchema.parse(projectId);
    const { finishDate } = finishProjectSchema.parse(input);
    if (isInFuture(finishDate)) return { success: false as const, error: FINISH_IN_FUTURE };

    const project = await findOwnProject(user.id, id);
    if (!project) return { success: false as const, error: PROJECT_NOT_FOUND };

    const finished = await prisma.$transaction(async (tx) => {
      await holdProject(tx, id);
      if (!(await offerToFinishProject(tx, id))) return false;
      await tx.project.update({
        where: { id },
        data: { status: "FINISHED", finishDate: finishDateToSave(finishDate) },
      });
      return true;
    });
    if (!finished) return { success: false as const, error: PROJECT_CHANGED };

    refreshProject(project.chartId);
    return { success: true as const };
  } catch (error) {
    return failure("finishProject", error, "Failed to mark the project finished");
  }
}

/** Takes a finish back, its date with it. */
export async function undoFinishPart(projectId: string, partId: string) {
  const user = await requireAuth();

  try {
    const where = { id: partIdSchema.parse(partId), projectId: partIdSchema.parse(projectId) };

    const project = await findOwnPartsProject(user.id, where.projectId, where.id);
    if (!project) return { success: false as const, error: PART_NOT_FOUND };

    await writeThenRecalculate(where.projectId, async (tx) => {
      await tx.projectPart.update({ where, data: { finishedAt: null, finishDate: null } });
    });

    refreshProject(project.chartId);
    return { success: true as const };
  } catch (error) {
    return failure("undoFinishPart", error, "Failed to undo the finish");
  }
}

/**
 * Removes a part and its picture. The database keeps its sessions and its files, and drops its
 * splits and ticks.
 */
export async function removePart(projectId: string, partId: string) {
  const user = await requireAuth();

  try {
    const where = { id: partIdSchema.parse(partId), projectId: partIdSchema.parse(projectId) };

    const project = await findOwnPartsProject(user.id, where.projectId, where.id);
    if (!project) return { success: false as const, error: PART_NOT_FOUND };

    const { result: removed } = await writeThenRecalculate(where.projectId, (tx) =>
      reworkChangedPartSums(tx, where.projectId, () => tx.projectPart.delete({ where })),
    );
    await discardStoredObjects([removed.pictureKey, removed.thumbnailKey], `part ${where.id}`);

    refreshProject(project.chartId);
    return { success: true as const };
  } catch (error) {
    return failure("removePart", error, "Failed to remove part");
  }
}

/**
 * The chart's own figures, once the project is held and both counts are still the ones she saw. Without
 * this, a tap on a stale page could clear a count she has since corrected elsewhere.
 */
async function holdCountsAsSeen(
  tx: Prisma.TransactionClient,
  projectId: string,
  seen: SeenCountsInput,
) {
  await holdProject(tx, projectId);
  const project = await tx.project.findUnique({
    where: { id: projectId },
    select: { chart: { select: PART_SIZE_SELECT }, ...PROJECT_PARTS_SELECT },
  });
  const asSeen =
    project?.chart.stitchCount === seen.ownCount && countedPartsSum(project) === seen.partsSum;
  if (!asSeen) throw new CountsRefusedError(COUNTS_CHANGED);
  return project.chart;
}

/** Keeps the count she typed, and remembers the parts' sum she kept it against. */
export async function keepOwnCount(projectId: string, input: SeenCountsInput) {
  const user = await requireAuth();

  try {
    const id = partIdSchema.parse(projectId);
    const seen = seenCountsSchema.parse(input);

    const project = await findOwnProject(user.id, id);
    if (!project) return { success: false as const, error: PROJECT_NOT_FOUND };

    await prisma.$transaction(async (tx) => {
      await holdCountsAsSeen(tx, id, seen);
      await tx.project.update({ where: { id }, data: { partsSumKept: seen.partsSum } });
    });

    refreshProject(project.chartId);
    return { success: true as const };
  } catch (error) {
    return failure("keepOwnCount", error, "Failed to keep the stitch count");
  }
}

/**
 * Clears the count she typed, so the total follows the parts from then on. A chart with no width ×
 * height is refused: the chart form will not save one that has neither.
 */
export async function followPartsSum(projectId: string, input: SeenCountsInput) {
  const user = await requireAuth();

  try {
    const id = partIdSchema.parse(projectId);
    const seen = seenCountsSchema.parse(input);

    const project = await findOwnProject(user.id, id);
    if (!project) return { success: false as const, error: PROJECT_NOT_FOUND };

    await prisma.$transaction(async (tx) => {
      const chart = await holdCountsAsSeen(tx, id, seen);
      if (!hasDimensions(chart)) throw new CountsRefusedError(NEEDS_DIMENSIONS);
      await tx.chart.update({
        where: { id: project.chartId },
        data: { stitchCount: 0, stitchCountApproximate: false },
      });
    });

    refreshProject(project.chartId);
    return { success: true as const };
  } catch (error) {
    return failure("followPartsSum", error, "Failed to use the parts' total");
  }
}
