import type { Prisma } from "@/generated/prisma/client";
import { projectCalcParams, threadNeed } from "@/components/features/supply-table/thread-need";

/**
 * Works a project's calculated thread needs out again from the fabric and settings it holds now.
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
  const project = await tx.project.findUnique({
    where: { id: projectId },
    select: {
      strandCount: true,
      overCount: true,
      wastePercent: true,
      fabric: { select: { count: true } },
      projectThreads: {
        where: { isNeedOverridden: false, stitchCount: { gt: 0 } },
        select: {
          id: true,
          stitchCount: true,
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
    const need = threadNeed(line.stitchCount, calcParams, line.thread.line);
    if (need === null || need === line.quantityRequired) continue;
    rowIdsByNeed.set(need, [...(rowIdsByNeed.get(need) ?? []), line.id]);
  }
  await writeNeeds(tx, rowIdsByNeed);
}

/**
 * Works every calculated need on the given thread lines out again, across every project, after a
 * line's length, strand structure or cut was saved. Each row is worked out
 * at its own project's fabric and settings. A line the calculator can no longer read turns its
 * figures back to Unknown: unlike a fabric, the line is what the figure was worked out from.
 * A need marked as typed keeps its figure. Returns how many rows changed.
 */
export async function reworkLineNeeds(
  tx: Prisma.TransactionClient,
  lineIds: string[],
): Promise<number> {
  if (lineIds.length === 0) return 0;
  const rows = await tx.projectThread.findMany({
    where: {
      isNeedOverridden: false,
      stitchCount: { gt: 0 },
      thread: { lineId: { in: lineIds } },
    },
    select: {
      id: true,
      stitchCount: true,
      quantityRequired: true,
      project: {
        select: {
          strandCount: true,
          overCount: true,
          wastePercent: true,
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
  let changed = 0;
  for (const row of rows) {
    const calcParams = projectCalcParams({
      ...row.project,
      fabricCount: row.project.fabric?.count,
    });
    const need = threadNeed(row.stitchCount, calcParams, row.thread.line);
    if (need === row.quantityRequired) continue;
    rowIdsByNeed.set(need, [...(rowIdsByNeed.get(need) ?? []), row.id]);
    changed += 1;
  }
  await writeNeeds(tx, rowIdsByNeed);
  return changed;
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
