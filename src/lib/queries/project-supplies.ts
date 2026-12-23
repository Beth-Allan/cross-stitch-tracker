import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import type { ProjectSupplies, SupplyRollup } from "@/types/supplies";

// The shapes live in `@/types` and this module reads them, never the other way round: they are
// consumed by client components, and an arrow pointing here would put `@/lib/db` one plain
// (non-type) import away from the browser bundle.
const EMPTY_ROLLUP: SupplyRollup = {
  count: 0,
  inHand: 0,
  unknown: 0,
  // Vacuously true, exactly as `[].every(...)` was: a junction with no rows is "not applicable"
  // at every surface that reads it, and the count is what decides that.
  allFulfilled: true,
  anyAcquired: false,
} as const;

export const EMPTY_PROJECT_SUPPLIES: ProjectSupplies = {
  threads: EMPTY_ROLLUP,
  beads: EMPTY_ROLLUP,
  specialty: EMPTY_ROLLUP,
} as const;

type TotalsGroup = {
  projectId: string;
  _count: { _all: number; quantityRequired: number };
  _max: { quantityAcquired: number | null };
};

type ShortfallGroup = {
  projectId: string;
  quantityRequired: number | null;
  _count: { _all: number };
  _sum: { quantityAcquired: number | null };
};

/**
 * Folds one junction's group reads into a rollup per project.
 *
 * A part-bought line counts in proportion, and a sum of ratios is not something `groupBy` can ask
 * for. Lines that share a need can still be summed first, since `Σ (a / r) = (Σ a) / r` when `r` is
 * the same, so the shortfall read groups by the need as well: one row per distinct need rather than
 * one per line. Every known line outside those groups is fulfilled and counts as exactly one.
 *
 * `anyAcquired` reads `_max`, not `_sum`: a maximum above zero means some row has been started
 * whatever the other rows hold, which a sum only reproduces while every quantity is non-negative
 * — a rule the write boundary enforces and the database does not.
 *
 * A row whose need is unknown (`quantityRequired` null, THR-011) is never in a shortfall group: no
 * SQL comparison with a null is true. That silence is exactly the trap: left alone it would read as
 * fulfilled. So the totals read also counts the column, which `COUNT(column)` does skipping nulls:
 * the gap between that and the row count is the unknown lines, and any one of them keeps the
 * junction unfulfilled.
 * Beads and specialty cannot hold a null need, so for them the gap is always 0 — one code path.
 */
function foldJunction(
  totals: TotalsGroup[],
  shortfalls: ShortfallGroup[],
): Map<string, SupplyRollup> {
  const shortByProject = new Map<string, { lines: number; inHand: number }>();
  for (const group of shortfalls) {
    // The read's own comparison never matches a null need; this narrows the column's type.
    if (group.quantityRequired === null) continue;
    const short = shortByProject.get(group.projectId) ?? { lines: 0, inHand: 0 };
    shortByProject.set(group.projectId, {
      lines: short.lines + group._count._all,
      inHand: short.inHand + (group._sum.quantityAcquired ?? 0) / group.quantityRequired,
    });
  }

  return new Map(
    totals.map((group) => {
      const short = shortByProject.get(group.projectId) ?? { lines: 0, inHand: 0 };
      const known = group._count.quantityRequired;
      const unknown = group._count._all - known;

      return [
        group.projectId,
        {
          count: group._count._all,
          inHand: known - short.lines + short.inHand,
          unknown,
          allFulfilled: short.lines === 0 && unknown === 0,
          anyAcquired: (group._max.quantityAcquired ?? 0) > 0,
        },
      ];
    }),
  );
}

/**
 * The kitting figures for every project matching `project`, as a few group rows per project
 * instead of every junction row.
 *
 * Six reads, not three: each junction needs its totals and — separately — the rows still short,
 * because no single aggregate can both sum a column and count rows against another column.
 * A project with no supply rows at all is absent from the map; callers fall back to
 * `EMPTY_PROJECT_SUPPLIES`, which is what an empty junction array used to mean.
 */
export async function summariseProjectSupplies(
  project: Prisma.ProjectWhereInput,
): Promise<Map<string, ProjectSupplies>> {
  const [
    threadTotals,
    threadShortfalls,
    beadTotals,
    beadShortfalls,
    specialtyTotals,
    specialtyShortfalls,
  ] = await Promise.all([
    prisma.projectThread.groupBy({
      by: ["projectId"],
      where: { project },
      _count: { _all: true, quantityRequired: true },
      _max: { quantityAcquired: true },
    }),
    prisma.projectThread.groupBy({
      by: ["projectId", "quantityRequired"],
      where: { project, quantityAcquired: { lt: prisma.projectThread.fields.quantityRequired } },
      _count: { _all: true },
      _sum: { quantityAcquired: true },
    }),
    prisma.projectBead.groupBy({
      by: ["projectId"],
      where: { project },
      _count: { _all: true, quantityRequired: true },
      _max: { quantityAcquired: true },
    }),
    prisma.projectBead.groupBy({
      by: ["projectId", "quantityRequired"],
      where: { project, quantityAcquired: { lt: prisma.projectBead.fields.quantityRequired } },
      _count: { _all: true },
      _sum: { quantityAcquired: true },
    }),
    prisma.projectSpecialty.groupBy({
      by: ["projectId"],
      where: { project },
      _count: { _all: true, quantityRequired: true },
      _max: { quantityAcquired: true },
    }),
    prisma.projectSpecialty.groupBy({
      by: ["projectId", "quantityRequired"],
      where: {
        project,
        quantityAcquired: { lt: prisma.projectSpecialty.fields.quantityRequired },
      },
      _count: { _all: true },
      _sum: { quantityAcquired: true },
    }),
  ]);

  const threads = foldJunction(threadTotals, threadShortfalls);
  const beads = foldJunction(beadTotals, beadShortfalls);
  const specialty = foldJunction(specialtyTotals, specialtyShortfalls);

  const supplies = new Map<string, ProjectSupplies>();
  for (const projectId of new Set([...threads.keys(), ...beads.keys(), ...specialty.keys()])) {
    supplies.set(projectId, {
      threads: threads.get(projectId) ?? EMPTY_ROLLUP,
      beads: beads.get(projectId) ?? EMPTY_ROLLUP,
      specialty: specialty.get(projectId) ?? EMPTY_ROLLUP,
    });
  }
  return supplies;
}

/** The three junctions as one supply list, which is how the kitting percentage counts them. */
export function totalSupplyRollup(supplies: ProjectSupplies): SupplyRollup {
  const parts = [supplies.threads, supplies.beads, supplies.specialty];

  return {
    count: parts.reduce((sum, p) => sum + p.count, 0),
    inHand: parts.reduce((sum, p) => sum + p.inHand, 0),
    unknown: parts.reduce((sum, p) => sum + p.unknown, 0),
    allFulfilled: parts.every((p) => p.allFulfilled),
    anyAcquired: parts.some((p) => p.anyAcquired),
  };
}
