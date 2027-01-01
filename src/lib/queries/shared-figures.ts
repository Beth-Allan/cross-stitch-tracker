import { projectCalcParams } from "@/components/features/supply-table/thread-need";
import type { Prisma } from "@/generated/prisma/client";
import { soFarOf, stitchesOf } from "@/lib/utils/colour-stitches";
import { sharedFigures, type LineToAdd, type TypedNeed } from "@/lib/utils/shared-figures";
import { skeinsBeforeRounding } from "@/lib/utils/skein-calculator";
import type { LineWithHave } from "@/lib/utils/shared-have";
import type { SharedLine, SharedSupply } from "@/types/shared-projects";

const LINE_SELECT = {
  id: true,
  projectId: true,
  quantityRequired: true,
  quantityAcquired: true,
  notInUse: true,
} as const;
const TYPED_SELECT = { typedNeed: true, workedOutNeed: true, updatedAt: true } as const;

const GROUP_SELECT = {
  id: true,
  threads: { select: { threadId: true, ...TYPED_SELECT } },
  beads: { select: { beadId: true, ...TYPED_SELECT } },
  specialty: { select: { specialtyItemId: true, ...TYPED_SELECT } },
  projects: {
    orderBy: [{ groupJoinedAt: "asc" }, { id: "asc" }],
    select: {
      groupJoinedAt: true,
      strandCount: true,
      overCount: true,
      wastePercent: true,
      plannedFabricCount: true,
      partsExpected: true,
      fabric: { select: { count: true } },
      _count: { select: { parts: true } },
      projectThreads: {
        select: {
          ...LINE_SELECT,
          threadId: true,
          stitchCount: true,
          isNeedOverridden: true,
          parts: { select: { stitchCount: true } },
          thread: {
            select: {
              line: {
                select: { skeinLengthMm: true, strandStructure: true, cutLengthInches: true },
              },
            },
          },
        },
      },
      projectBeads: { select: { ...LINE_SELECT, beadId: true } },
      projectSpecialty: { select: { ...LINE_SELECT, specialtyItemId: true } },
    },
  },
} satisfies Prisma.ProjectGroupSelect;

type Group = Prisma.ProjectGroupGetPayload<{ select: typeof GROUP_SELECT }>;
type Project = Group["projects"][number];
type ThreadRow = Project["projectThreads"][number];
type OtherRow = Omit<Project["projectBeads"][number], "beadId">;
type Line = LineToAdd & LineWithHave & { joinedAt: Date | null };
type Hers = TypedNeed & { updatedAt: Date };

/** A supply these projects share: its figures, and each project's line for it as they joined. */
export interface SupplyWithLines {
  figures: SharedSupply;
  lines: (LineWithHave & Pick<LineToAdd, "projectId">)[];
}

/**
 * What each of these shared projects needs and has of every supply on their lists, ticked or not,
 * by the shared projects' id. An id that is missing or someone else's has no entry.
 */
export async function getSharedFigures(
  db: Pick<Prisma.TransactionClient, "projectGroup">,
  userId: string,
  sharedProjectsIds: string[],
): Promise<Map<string, SharedSupply[]>> {
  const groups = await readSupplies(db, { userId, id: { in: sharedProjectsIds } });
  return new Map([...groups].map(([id, supplies]) => [id, supplies.map(({ figures }) => figures)]));
}

/**
 * The supplies each shared project uses, with the shared figures, by the project's id. It answers
 * for every project that shares with one matching `project`, whether or not it matches itself. A
 * project that uses none of the shared supplies has no entry.
 */
export async function getSharedSuppliesInUse(
  db: Pick<Prisma.TransactionClient, "projectGroup">,
  userId: string,
  project: Prisma.ProjectWhereInput,
): Promise<Map<string, SharedSupply[]>> {
  const groups = await readSupplies(db, { userId, projects: { some: project } });
  const inUse = new Map<string, SharedSupply[]>();
  for (const { figures, lines } of [...groups.values()].flat()) {
    for (const { projectId, notInUse } of lines) {
      if (!notInUse) inUse.set(projectId, [...(inUse.get(projectId) ?? []), figures]);
    }
  }
  return inUse;
}

/** One supply on these shared projects' list, or null when it is not there or they are not hers. */
export async function getSupplyWithLines(
  db: Pick<Prisma.TransactionClient, "projectGroup">,
  userId: string,
  sharedProjectsId: string,
  { kind, supplyId }: Pick<SharedLine, "kind" | "supplyId">,
): Promise<SupplyWithLines | null> {
  const supplies = (await readSupplies(db, { userId, id: sharedProjectsId })).get(sharedProjectsId);
  const isIt = ({ figures }: SupplyWithLines) =>
    figures.kind === kind && figures.supplyId === supplyId;
  return supplies?.find(isIt) ?? null;
}

async function readSupplies(
  db: Pick<Prisma.TransactionClient, "projectGroup">,
  where: Prisma.ProjectGroupWhereInput & { userId: string },
): Promise<Map<string, SupplyWithLines[]>> {
  const groups = await db.projectGroup.findMany({ where, select: GROUP_SELECT });
  return new Map(groups.map((group) => [group.id, suppliesOf(group)]));
}

function suppliesOf({ projects, ...typed }: Group): SupplyWithLines[] {
  return [
    ...addUp(
      "thread",
      projects.flatMap((project) =>
        project.projectThreads.map((row) => [row.threadId, threadLine(project, row)] as const),
      ),
      new Map(typed.threads.map((hers) => [hers.threadId, hers])),
    ),
    ...addUp(
      "bead",
      projects.flatMap((project) =>
        project.projectBeads.map((row) => [row.beadId, otherLine(project, row)] as const),
      ),
      new Map(typed.beads.map((hers) => [hers.beadId, hers])),
    ),
    ...addUp(
      "specialty",
      projects.flatMap((project) =>
        project.projectSpecialty.map(
          (row) => [row.specialtyItemId, otherLine(project, row)] as const,
        ),
      ),
      new Map(typed.specialty.map((hers) => [hers.specialtyItemId, hers])),
    ),
  ];
}

function addUp(
  kind: SharedSupply["kind"],
  lines: (readonly [supplyId: string, line: Line])[],
  typed: Map<string, Hers>,
): SupplyWithLines[] {
  const bySupply = new Map<string, Line[]>();
  for (const [supplyId, line] of lines) {
    const same = bySupply.get(supplyId);
    if (same) same.push(line);
    else bySupply.set(supplyId, [line]);
  }
  return [...bySupply].map(([supplyId, same]) => {
    const hers = typed.get(supplyId) ?? null;
    const figures = sharedFigures(same, hers);
    const joinedSince = figures.mustChoose && hers ? joinedAfter(same, hers.updatedAt) : [];
    return { figures: { kind, supplyId, ...figures, joinedSince }, lines: same };
  });
}

function joinedAfter(lines: Line[], typedAt: Date): string[] {
  return lines
    .filter(({ notInUse, joinedAt }) => !notInUse && joinedAt !== null && joinedAt > typedAt)
    .map(({ projectId }) => projectId);
}

function otherLine({ groupJoinedAt }: Project, row: OtherRow): Line {
  return {
    id: row.id,
    joinedAt: groupJoinedAt,
    ownNeed: row.quantityRequired,
    projectId: row.projectId,
    need: row.quantityRequired,
    have: row.quantityAcquired,
    notInUse: row.notInUse,
    soFar: null,
  };
}

function threadLine(project: Project, row: ThreadRow): Line {
  return {
    id: row.id,
    joinedAt: project.groupJoinedAt,
    ownNeed: row.quantityRequired,
    projectId: row.projectId,
    need: threadNeedToAdd(project, row),
    have: row.quantityAcquired,
    notInUse: row.notInUse,
    soFar: soFarOf(row, {
      partsIn: project._count.parts,
      partsExpected: project.partsExpected,
    }),
  };
}

/**
 * A line she typed a need on, one with no stitches, and one the calculator cannot read all count
 * as the number their project shows, which for the last is usually unknown.
 */
function threadNeedToAdd(project: Project, row: ThreadRow): LineToAdd["need"] {
  const stitchCount = stitchesOf(row);
  if (row.isNeedOverridden || stitchCount <= 0) return row.quantityRequired;
  const calcParams = projectCalcParams({ ...project, fabricCount: project.fabric?.count });
  return (
    skeinsBeforeRounding({ stitchCount, ...calcParams, line: row.thread.line }) ??
    row.quantityRequired
  );
}
