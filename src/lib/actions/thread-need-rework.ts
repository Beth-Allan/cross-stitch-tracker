import type { Prisma } from "@/generated/prisma/client";
import { projectCalcParams, threadNeed } from "@/components/features/supply-table/thread-need";
import { stitchesOf } from "@/lib/utils/colour-stitches";

/** A line with stitches to work from: a count of its own, or one typed for a part. */
export const HAS_STITCHES = {
  OR: [{ stitchCount: { gt: 0 } }, { parts: { some: { stitchCount: { not: null } } } }],
} satisfies Prisma.ProjectThreadWhereInput;

const STITCHES_SELECT = {
  stitchCount: true,
  parts: { select: { stitchCount: true } },
} as const;

/**
 * Works a project's calculated thread needs out again from the fabric, count and settings it holds
 * now.
 * Every write that changes one of those calls this inside its own transaction, so a saved figure
 * follows the change whichever page made it, and the two commit or fail together.
 *
 * A line marked as typed keeps its figure. So does one the calculator cannot read: a fabric says
 * nothing about a length nobody knows, so a change here never turns a figure into Unknown.
 */
export async function reworkCalculatedNeeds(
  tx: Prisma.TransactionClient,
  projectId: string,
): Promise<void> {
  await reworkProjectNeeds(tx, projectId, {
    which: HAS_STITCHES,
    unreadable: "keeps its figure",
  });
}

/**
 * Runs a write that may change what a project's parts say of its colours, then works out again the
 * need of each colour whose parts' sum came out different. A colour with a count of its own never
 * reads the parts. One whose last counted part went starts at 1 again, and one the calculator
 * cannot read turns Unknown, both as when its own count is typed.
 */
export async function reworkChangedPartSums<Result>(
  tx: Prisma.TransactionClient,
  projectId: string,
  write: () => Promise<Result>,
): Promise<Result> {
  const before = await partSums(tx, projectId);
  const result = await write();
  const after = await partSums(tx, projectId);

  const changed = [...new Set([...before.keys(), ...after.keys()])].filter(
    (id) => (before.get(id) ?? 0) !== (after.get(id) ?? 0),
  );
  if (changed.length > 0) {
    await reworkProjectNeeds(tx, projectId, {
      which: { id: { in: changed }, stitchCount: 0 },
      unreadable: "turns Unknown",
    });
  }
  return result;
}

/** Works one colour's need out from its parts' stitches, where those are what it has. */
export async function reworkNeedFromParts(
  tx: Prisma.TransactionClient,
  projectId: string,
  projectThreadId: string,
): Promise<void> {
  await reworkProjectNeeds(tx, projectId, {
    which: {
      id: projectThreadId,
      stitchCount: 0,
      parts: { some: { stitchCount: { not: null } } },
    },
    unreadable: "turns Unknown",
  });
}

async function partSums(
  tx: Prisma.TransactionClient,
  projectId: string,
): Promise<Map<string, number>> {
  const sums = await tx.projectPartThread.groupBy({
    by: ["projectThreadId"],
    where: { projectId, stitchCount: { not: null } },
    _sum: { stitchCount: true },
  });
  return new Map(sums.map((sum) => [sum.projectThreadId, sum._sum.stitchCount ?? 0]));
}

async function reworkProjectNeeds(
  tx: Prisma.TransactionClient,
  projectId: string,
  {
    which,
    unreadable,
  }: {
    which: Prisma.ProjectThreadWhereInput;
    unreadable: "keeps its figure" | "turns Unknown";
  },
): Promise<void> {
  const project = await tx.project.findUnique({
    where: { id: projectId },
    select: {
      strandCount: true,
      overCount: true,
      wastePercent: true,
      plannedFabricCount: true,
      fabric: { select: { count: true } },
      projectThreads: {
        where: { isNeedOverridden: false, ...which },
        select: {
          id: true,
          ...STITCHES_SELECT,
          quantityRequired: true,
          thread: {
            select: {
              line: {
                select: { skeinLengthMm: true, strandStructure: true, cutLengthInches: true },
              },
            },
          },
        },
      },
    },
  });
  if (!project) return;

  const calcParams = projectCalcParams({ ...project, fabricCount: project.fabric?.count });
  const rowIdsByNeed = new Map<number | null, string[]>();
  for (const line of project.projectThreads) {
    const need = threadNeed(stitchesOf(line), calcParams, line.thread.line);
    if (need === null && unreadable === "keeps its figure") continue;
    if (need === line.quantityRequired) continue;
    rowIdsByNeed.set(need, [...(rowIdsByNeed.get(need) ?? []), line.id]);
  }
  await writeNeeds(tx, rowIdsByNeed);
}

/**
 * Works every calculated need on the given thread lines out again, across every project, after a
 * line's length, strand structure or cut was saved. Each row is worked out
 * at its own project's fabric and settings. A line the calculator can no longer read turns its
 * figures back to Unknown: unlike a fabric, the line is what the figure was worked out from.
 * A need marked as typed keeps its figure.
 */
export async function reworkLineNeeds(
  tx: Prisma.TransactionClient,
  lineIds: string[],
): Promise<void> {
  if (lineIds.length === 0) return;
  const rows = await tx.projectThread.findMany({
    where: {
      isNeedOverridden: false,
      ...HAS_STITCHES,
      thread: { lineId: { in: lineIds } },
    },
    select: {
      id: true,
      ...STITCHES_SELECT,
      quantityRequired: true,
      project: {
        select: {
          strandCount: true,
          overCount: true,
          wastePercent: true,
          plannedFabricCount: true,
          fabric: { select: { count: true } },
        },
      },
      thread: {
        select: {
          line: {
            select: { skeinLengthMm: true, strandStructure: true, cutLengthInches: true },
          },
        },
      },
    },
  });

  const rowIdsByNeed = new Map<number | null, string[]>();
  for (const row of rows) {
    const calcParams = projectCalcParams({
      ...row.project,
      fabricCount: row.project.fabric?.count,
    });
    const need = threadNeed(stitchesOf(row), calcParams, row.thread.line);
    if (need === row.quantityRequired) continue;
    rowIdsByNeed.set(need, [...(rowIdsByNeed.get(need) ?? []), row.id]);
  }
  await writeNeeds(tx, rowIdsByNeed);
}

/** Rows reaching the same figure share one write, which keeps a large rework inside the time limit. */
async function writeNeeds(
  tx: Prisma.TransactionClient,
  rowIdsByNeed: Map<number | null, string[]>,
): Promise<void> {
  for (const [need, ids] of rowIdsByNeed) {
    await tx.projectThread.updateMany({
      where: { id: { in: ids } },
      data: { quantityRequired: need },
    });
  }
}
