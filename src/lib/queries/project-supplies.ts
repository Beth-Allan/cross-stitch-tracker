import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { getSharedSuppliesInUse } from "@/lib/queries/shared-figures";
import { soFarOf } from "@/lib/utils/colour-stitches";
import { hasCeiling, isStillToBuy, type SupplyLine } from "@/lib/utils/kitting";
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

type SoFarLine = {
  projectId: string;
  quantityRequired: number | null;
  quantityAcquired: number;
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
 *
 * A line whose need is only so far (`soFar`) counts as short with nothing in hand (KIT-009). What it
 * holds comes out of its group before the division, where the figures are whole, so that no rounding
 * is left behind to read as something in hand.
 */
function foldJunction(
  totals: TotalsGroup[],
  shortfalls: ShortfallGroup[],
  soFar: SoFarLine[] = [],
): Map<string, SupplyRollup> {
  const shortByProject = new Map<string, { lines: number; inHand: number }>();
  const soFarBought = new Map<string, number>();
  const groupKey = (line: { projectId: string; quantityRequired: number | null }) =>
    `${line.projectId}:${line.quantityRequired}`;
  for (const line of soFar) {
    // Asked of the bare figures, as the shortfall read asks it: is the line in one of its groups?
    if (isStillToBuy(line)) {
      const bought = soFarBought.get(groupKey(line)) ?? 0;
      soFarBought.set(groupKey(line), bought + line.quantityAcquired);
    } else {
      // Its need is met so far, so the shortfall read left it out
      const short = shortByProject.get(line.projectId) ?? { lines: 0, inHand: 0 };
      shortByProject.set(line.projectId, { ...short, lines: short.lines + 1 });
    }
  }

  for (const group of shortfalls) {
    // The read's own comparison never matches a null need; this narrows the column's type.
    if (group.quantityRequired === null) continue;
    const short = shortByProject.get(group.projectId) ?? { lines: 0, inHand: 0 };
    const bought = (group._sum.quantityAcquired ?? 0) - (soFarBought.get(groupKey(group)) ?? 0);
    shortByProject.set(group.projectId, {
      lines: short.lines + group._count._all,
      inHand: short.inHand + bought / group.quantityRequired,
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
 * The thread lines with some in hand whose need is only so far.
 *
 * No group read can tell one: it takes the line's parts and how many parts she expects. So the
 * lines that might be are read whole and `colourStitches` decides. The filter keeps that read small:
 * a line qualifies only if it is counted part by part with some in hand, and either a part is
 * uncounted or the project is one she expects a number of parts for. One with nothing in hand is
 * short already, and an unknown need already counts for nothing.
 */
async function readSoFarLines(project: Prisma.ProjectWhereInput): Promise<SoFarLine[]> {
  const lines = await prisma.projectThread.findMany({
    where: {
      project,
      notInUse: false,
      stitchCount: 0,
      isNeedOverridden: false,
      quantityRequired: { not: null },
      quantityAcquired: { gt: 0 },
      parts: { some: { stitchCount: { gt: 0 } } },
      OR: [
        { parts: { some: { stitchCount: null } } },
        { project: { partsExpected: { not: null } } },
      ],
    },
    select: {
      projectId: true,
      stitchCount: true,
      isNeedOverridden: true,
      quantityRequired: true,
      quantityAcquired: true,
      parts: { select: { stitchCount: true } },
      project: { select: { partsExpected: true, _count: { select: { parts: true } } } },
    },
  });

  return lines.filter((line) => {
    const { partsExpected, _count } = line.project;
    return soFarOf(line, { partsIn: _count.parts, partsExpected }) !== null;
  });
}

/** One junction's lines rolled up by the rule `foldJunction` follows, for lines already in hand. */
function rollUp(lines: SupplyLine[]): SupplyRollup {
  return {
    count: lines.length,
    inHand: lines.reduce((sum, line) => {
      if (!isStillToBuy(line)) return sum + 1;
      return hasCeiling(line) ? sum + line.quantityAcquired / line.quantityRequired : sum;
    }, 0),
    unknown: lines.filter(({ quantityRequired }) => quantityRequired === null).length,
    allFulfilled: !lines.some(isStillToBuy),
    anyAcquired: lines.some(({ quantityAcquired }) => quantityAcquired > 0),
  };
}

/**
 * The kitting figures of the projects that share supplies: each one's own lines in use, judged by
 * what all its shared projects need and have of them. A shared need is worked out in code, so no
 * group read can give these. As `getSharedSuppliesInUse`, it answers for every project that shares
 * with one matching `project`.
 */
export async function summariseSharedSupplies(
  project: Prisma.ProjectWhereInput & { userId: string },
): Promise<Map<string, ProjectSupplies>> {
  const inUse = await getSharedSuppliesInUse(prisma, project.userId, project);
  return new Map(
    [...inUse].map(([projectId, supplies]) => {
      const ofKind = (kind: (typeof supplies)[number]["kind"]) =>
        rollUp(
          supplies
            .filter((supply) => supply.kind === kind)
            .map(({ need, have, soFar }) => ({
              quantityRequired: need,
              quantityAcquired: have,
              soFar: soFar[0]?.reason,
            })),
        );
      return [
        projectId,
        { threads: ofKind("thread"), beads: ofKind("bead"), specialty: ofKind("specialty") },
      ];
    }),
  );
}

/**
 * The kitting figures for every project matching `project`, as a few group rows per project
 * instead of every junction row.
 *
 * Two group reads per junction, not one: each needs its totals and — separately — the rows still
 * short, because no single aggregate can both sum a column and count rows against another column.
 * Threads take one more, for the lines whose need is only so far.
 * A line the project does not use is in none of them.
 * A project that shares its supplies then takes its figures from `summariseSharedSupplies` instead.
 * A project with no supply rows in use is absent from the map; callers fall back to
 * `EMPTY_PROJECT_SUPPLIES`, which is what an empty junction array used to mean.
 */
export async function summariseProjectSupplies(
  project: Prisma.ProjectWhereInput & { userId: string },
): Promise<Map<string, ProjectSupplies>> {
  const used = { project, notInUse: false };
  const [
    threadTotals,
    threadShortfalls,
    beadTotals,
    beadShortfalls,
    specialtyTotals,
    specialtyShortfalls,
    soFarLines,
    shared,
  ] = await Promise.all([
    prisma.projectThread.groupBy({
      by: ["projectId"],
      where: used,
      _count: { _all: true, quantityRequired: true },
      _max: { quantityAcquired: true },
    }),
    prisma.projectThread.groupBy({
      by: ["projectId", "quantityRequired"],
      where: { ...used, quantityAcquired: { lt: prisma.projectThread.fields.quantityRequired } },
      _count: { _all: true },
      _sum: { quantityAcquired: true },
    }),
    prisma.projectBead.groupBy({
      by: ["projectId"],
      where: used,
      _count: { _all: true, quantityRequired: true },
      _max: { quantityAcquired: true },
    }),
    prisma.projectBead.groupBy({
      by: ["projectId", "quantityRequired"],
      where: { ...used, quantityAcquired: { lt: prisma.projectBead.fields.quantityRequired } },
      _count: { _all: true },
      _sum: { quantityAcquired: true },
    }),
    prisma.projectSpecialty.groupBy({
      by: ["projectId"],
      where: used,
      _count: { _all: true, quantityRequired: true },
      _max: { quantityAcquired: true },
    }),
    prisma.projectSpecialty.groupBy({
      by: ["projectId", "quantityRequired"],
      where: {
        ...used,
        quantityAcquired: { lt: prisma.projectSpecialty.fields.quantityRequired },
      },
      _count: { _all: true },
      _sum: { quantityAcquired: true },
    }),
    readSoFarLines(project),
    summariseSharedSupplies(project),
  ]);

  const threads = foldJunction(threadTotals, threadShortfalls, soFarLines);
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
  return new Map([...supplies, ...shared]);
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
