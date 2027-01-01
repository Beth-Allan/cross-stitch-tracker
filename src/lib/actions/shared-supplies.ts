import type { Prisma } from "@/generated/prisma/client";
import {
  CannotShareError,
  holdSharedProjects,
  removingLines,
} from "@/lib/actions/shared-project-members";
import { getSupplyWithLines } from "@/lib/queries/shared-figures";
import { getProjectsWithLines } from "@/lib/queries/shared-projects";
import { mostToHave, shareOut } from "@/lib/utils/shared-have";
import type { SharedLine } from "@/types/shared-projects";

/** Why a supply is not added again: a page read before another tab added it still offers it. */
export const ON_THE_LIST_ALREADY = "That is on the shared list already.";

const OFF_THE_LIST = "That is no longer on the shared list. Reload the page.";

/**
 * What she types for a supply that projects share, and what is on their list. Each write holds the shared projects before it
 * touches a line, in the order `shared-project-members.ts` gives, so none works from what another is
 * about to change. It lives outside the action files because an export from one of those is an address
 * anyone can call.
 */

type Kind = SharedLine["kind"];
type Supply = Pick<SharedLine, "kind" | "supplyId">;
type LineHave = { kind: Kind; id: string; have: number };

export async function writeHave(
  db: Pick<Prisma.TransactionClient, "projectThread" | "projectBead" | "projectSpecialty">,
  { kind, id, have }: LineHave,
): Promise<void> {
  const update = { where: { id }, data: { quantityAcquired: have } };
  if (kind === "thread") await db.projectThread.update(update);
  else if (kind === "bead") await db.projectBead.update(update);
  else await db.projectSpecialty.update(update);
}

async function supplyOf(tx: Prisma.TransactionClient, { kind, id }: LineHave): Promise<string> {
  const where = { where: { id } };
  if (kind === "thread") return (await tx.projectThread.findUniqueOrThrow(where)).threadId;
  if (kind === "bead") return (await tx.projectBead.findUniqueOrThrow(where)).beadId;
  return (await tx.projectSpecialty.findUniqueOrThrow(where)).specialtyItemId;
}

/**
 * Saves a have on one project's own line, once `writeRest` has saved whatever else came with it, and
 * answers with what was saved. The limit is on all the projects' haves together, so a leftover one
 * line holds for the others is not cut back. The caller has checked the line is hers.
 */
export async function saveLineHave(
  tx: Prisma.TransactionClient,
  userId: string,
  sharedProjectsId: string,
  line: LineHave,
  writeRest?: () => Promise<unknown>,
): Promise<number> {
  await holdSharedProjects(tx, userId, sharedProjectsId);
  await writeRest?.();

  const supply = { kind: line.kind, supplyId: await supplyOf(tx, line) };
  const shared = await getSupplyWithLines(tx, userId, sharedProjectsId, supply);
  const now = shared?.lines.find(({ id }) => id === line.id);
  // The limit to use is no longer this one; saved again, it takes the project's own
  if (!shared || !now) throw new Error("The project stopped sharing before its have was saved");

  const onOthers = shared.figures.have - now.have;
  const have = Math.min(line.have, mostToHave(shared.lines, shared.figures) - onOthers);
  await writeHave(tx, { ...line, have });
  return have;
}

async function holdHers(tx: Prisma.TransactionClient, userId: string, sharedProjectsId: string) {
  if (!(await holdSharedProjects(tx, userId, sharedProjectsId))) {
    throw new CannotShareError("Shared projects not found");
  }
}

async function holdSupply(
  tx: Prisma.TransactionClient,
  userId: string,
  sharedProjectsId: string,
  supply: Supply,
) {
  await holdHers(tx, userId, sharedProjectsId);
  const shared = await getSupplyWithLines(tx, userId, sharedProjectsId, supply);
  if (!shared) throw new CannotShareError(OFF_THE_LIST);
  return shared;
}

/**
 * Puts a supply on the shared list, in use on every project there. A line with no stitches typed
 * needs 1, which is what the database gives a new one.
 */
export async function addForAll(
  tx: Prisma.TransactionClient,
  userId: string,
  sharedProjectsId: string,
  supply: Supply,
): Promise<void> {
  await holdHers(tx, userId, sharedProjectsId);
  if (await getSupplyWithLines(tx, userId, sharedProjectsId, supply)) {
    throw new CannotShareError(ON_THE_LIST_ALREADY);
  }
  const projects = await tx.project.findMany({
    where: { groupId: sharedProjectsId, userId },
    select: { id: true },
  });

  const { kind, supplyId } = supply;
  const lines = projects.map(({ id }) => ({ projectId: id }));
  if (kind === "thread") {
    await tx.projectThread.createMany({
      data: lines.map((line) => ({ ...line, threadId: supplyId })),
    });
  } else if (kind === "bead") {
    await tx.projectBead.createMany({ data: lines.map((line) => ({ ...line, beadId: supplyId })) });
  } else {
    await tx.projectSpecialty.createMany({
      data: lines.map((line) => ({ ...line, specialtyItemId: supplyId })),
    });
  }
}

/**
 * Ticks or unticks supplies on the shared list for one project. An unticked line keeps its stitches
 * and its have for when it is ticked again; ticking a supply the project has no line for makes one.
 */
export async function chooseForOne(
  tx: Prisma.TransactionClient,
  userId: string,
  sharedProjectsId: string,
  { projectId, supplies, isUsed }: { projectId: string; supplies: Supply[]; isUsed: boolean },
): Promise<void> {
  await holdHers(tx, userId, sharedProjectsId);
  const projects = (await getProjectsWithLines(tx, userId, sharedProjectsId)) ?? [];
  if (!projects.some(({ id }) => id === projectId)) throw new CannotShareError("Project not found");

  const keyOf = ({ kind, supplyId }: Supply) => `${kind}:${supplyId}`;
  const listed = new Set(projects.flatMap(({ lines }) => lines.map(keyOf)));
  if (!supplies.every((supply) => listed.has(keyOf(supply)))) {
    throw new CannotShareError(OFF_THE_LIST);
  }

  const idsOf = (kind: Kind) =>
    supplies.filter((supply) => supply.kind === kind).map(({ supplyId }) => supplyId);
  const threadIds = idsOf("thread");
  const beadIds = idsOf("bead");
  const specialtyItemIds = idsOf("specialty");

  const data = { notInUse: !isUsed };
  await tx.projectThread.updateMany({ where: { projectId, threadId: { in: threadIds } }, data });
  await tx.projectBead.updateMany({ where: { projectId, beadId: { in: beadIds } }, data });
  await tx.projectSpecialty.updateMany({
    where: { projectId, specialtyItemId: { in: specialtyItemIds } },
    data,
  });
  if (!isUsed) return;

  await tx.projectThread.createMany({
    data: threadIds.map((threadId) => ({ projectId, threadId })),
    skipDuplicates: true,
  });
  await tx.projectBead.createMany({
    data: beadIds.map((beadId) => ({ projectId, beadId })),
    skipDuplicates: true,
  });
  await tx.projectSpecialty.createMany({
    data: specialtyItemIds.map((specialtyItemId) => ({ projectId, specialtyItemId })),
    skipDuplicates: true,
  });
}

/** Takes a supply off every project, ticked or not, and what she typed for it with it. */
export async function removeForAll(
  tx: Prisma.TransactionClient,
  userId: string,
  sharedProjectsId: string,
  supply: Supply,
): Promise<void> {
  await holdSupply(tx, userId, sharedProjectsId, supply);
  const { kind, supplyId } = supply;
  const project = { groupId: sharedProjectsId, userId };
  await removingLines(tx, userId, sharedProjectsId, () => {
    if (kind === "thread") {
      return tx.projectThread.deleteMany({ where: { threadId: supplyId, project } });
    }
    if (kind === "bead") {
      return tx.projectBead.deleteMany({ where: { beadId: supplyId, project } });
    }
    return tx.projectSpecialty.deleteMany({ where: { specialtyItemId: supplyId, project } });
  });
}

/** Shares a have out across the projects' own lines, and answers with the total that was saved. */
export async function saveHaveForAll(
  tx: Prisma.TransactionClient,
  userId: string,
  sharedProjectsId: string,
  { have, ...supply }: Supply & { have: number },
): Promise<number> {
  const { figures, lines } = await holdSupply(tx, userId, sharedProjectsId, supply);
  const total = Math.min(have, mostToHave(lines, figures));
  for (const [id, lineHave] of shareOut(lines, total)) {
    await writeHave(tx, { kind: supply.kind, id, have: lineHave });
  }
  return total;
}

/**
 * Keeps a need of hers, or drops it when null. It is kept with the worked-out need her screen showed,
 * which a page left open may have shown lower than it is by now: she is then still asked about the rise.
 * Answers with the need that counts, which is then the larger of the two.
 */
export async function saveNeedForAll(
  tx: Prisma.TransactionClient,
  userId: string,
  groupId: string,
  { kind, supplyId }: Supply,
  typed: { need: number; against: number | null } | null,
): Promise<number | null> {
  await holdSupply(tx, userId, groupId, { kind, supplyId });
  const hers = typed && { typedNeed: typed.need, workedOutNeed: typed.against };

  if (kind === "thread") {
    const key = { groupId, threadId: supplyId };
    if (!hers) await tx.projectGroupThread.deleteMany({ where: key });
    else {
      await tx.projectGroupThread.upsert({
        where: { groupId_threadId: key },
        update: hers,
        create: { ...key, ...hers },
      });
    }
  } else if (kind === "bead") {
    const key = { groupId, beadId: supplyId };
    if (!hers) await tx.projectGroupBead.deleteMany({ where: key });
    else {
      await tx.projectGroupBead.upsert({
        where: { groupId_beadId: key },
        update: hers,
        create: { ...key, ...hers },
      });
    }
  } else {
    const key = { groupId, specialtyItemId: supplyId };
    if (!hers) await tx.projectGroupSpecialty.deleteMany({ where: key });
    else {
      await tx.projectGroupSpecialty.upsert({
        where: { groupId_specialtyItemId: key },
        update: hers,
        create: { ...key, ...hers },
      });
    }
  }

  const now = await getSupplyWithLines(tx, userId, groupId, { kind, supplyId });
  return now?.figures.need ?? null;
}
