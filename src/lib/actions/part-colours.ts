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
 * colour to tick is not one the project uses, or one to count is not on the part, nothing is saved.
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
  if (stitches.length === 0) return;
  const countOf = new Map(stitches.map(({ colourId, stitchCount }) => [colourId, stitchCount]));
  // One statement, since a write for each colour of a large part would outlast the transaction. The
  // list of counts cannot carry a null, so none travels as 0, which no count can be.
  // Safe as raw SQL: every value is a bound parameter, every caller has checked the part and its
  // project are hers, and the WHERE names both, so no other part's row can match.
  const saved = await tx.$executeRaw`
    UPDATE "ProjectPartThread" AS tick
    SET "stitchCount" = NULLIF(typed.count, 0), "updatedAt" = now() AT TIME ZONE 'UTC'
    FROM unnest(
      ${[...countOf.keys()]}::text[],
      ${[...countOf.values()].map((count) => count ?? 0)}::int[]
    ) AS typed(id, count)
    WHERE tick."projectThreadId" = typed.id
      AND tick."partId" = ${partId}
      AND tick."projectId" = ${projectId}`;
  if (saved !== countOf.size) throw new ColoursChangedError();
}

async function tickColours(
  tx: Prisma.TransactionClient,
  { projectId, partId, colourIds, untickedColourIds = [] }: ColourChange,
): Promise<void> {
  const wanted = [...new Set(colourIds)];
  if (wanted.length > 0) {
    const onProject = {
      where: { projectId, notInUse: false, id: { in: wanted } },
      select: { id: true },
    };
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
