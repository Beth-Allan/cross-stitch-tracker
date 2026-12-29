import type { Prisma } from "@/generated/prisma/client";
import { reworkChangedPartSums } from "@/lib/actions/thread-need-rework";

/** Thrown inside the transaction, so whatever it had already written is taken back. */
export class ColoursChangedError extends Error {
  constructor() {
    super("A colour has gone. Reload the page and pick again.");
  }
}

interface ColourChange {
  projectId: string;
  partId: string;
  /** Rows of the project's own supply list, whichever of the three kinds each is */
  colourIds: string[];
  untickedColourIds?: string[];
  /** Threads the part uses, each with its stitches in it, or null to take them back */
  stitches?: { colourId: string; stitchCount: number | null }[];
}

/**
 * Ticks and unticks the project's colours on a part and saves the stitches typed for them, with the
 * skeins that follow. One already ticked keeps its row, and with it the stitches it holds. When a
 * colour to tick is not on the project, or one to count is not on the part, nothing is saved.
 *
 * It lives outside the action file because an export from one of those is an address anyone can call.
 */
export async function changeColours(
  tx: Prisma.TransactionClient,
  change: ColourChange,
): Promise<void> {
  await reworkChangedPartSums(tx, change.projectId, async () => {
    await tickColours(tx, change);
    await countStitches(tx, change);
  });
}

async function countStitches(
  tx: Prisma.TransactionClient,
  { projectId, partId, stitches = [] }: ColourChange,
): Promise<void> {
  for (const { colourId, stitchCount } of stitches) {
    const { count } = await tx.projectPartThread.updateMany({
      where: { projectId, partId, projectThreadId: colourId },
      data: { stitchCount },
    });
    if (count === 0) throw new ColoursChangedError();
  }
}

async function tickColours(
  tx: Prisma.TransactionClient,
  { projectId, partId, colourIds, untickedColourIds = [] }: ColourChange,
): Promise<void> {
  const wanted = [...new Set(colourIds)];
  if (wanted.length > 0) {
    const onProject = { where: { projectId, id: { in: wanted } }, select: { id: true } };
    const threads = await tx.projectThread.findMany(onProject);
    const beads = await tx.projectBead.findMany(onProject);
    const specialty = await tx.projectSpecialty.findMany(onProject);
    if (threads.length + beads.length + specialty.length !== wanted.length) {
      throw new ColoursChangedError();
    }

    const tick = { projectId, partId };
    await tx.projectPartThread.createMany({
      data: threads.map(({ id }) => ({ ...tick, projectThreadId: id })),
      skipDuplicates: true,
    });
    await tx.projectPartBead.createMany({
      data: beads.map(({ id }) => ({ ...tick, projectBeadId: id })),
      skipDuplicates: true,
    });
    await tx.projectPartSpecialty.createMany({
      data: specialty.map(({ id }) => ({ ...tick, projectSpecialtyId: id })),
      skipDuplicates: true,
    });
  }

  if (untickedColourIds.length > 0) {
    const gone = { in: untickedColourIds };
    await tx.projectPartThread.deleteMany({ where: { partId, projectThreadId: gone } });
    await tx.projectPartBead.deleteMany({ where: { partId, projectBeadId: gone } });
    await tx.projectPartSpecialty.deleteMany({ where: { partId, projectSpecialtyId: gone } });
  }
}
