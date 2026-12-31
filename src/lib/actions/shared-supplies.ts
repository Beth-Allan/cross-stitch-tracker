import type { Prisma } from "@/generated/prisma/client";
import { CannotShareError, holdSharedProjects } from "@/lib/actions/shared-project-members";
import { getSupplyWithLines } from "@/lib/queries/shared-figures";
import { mostToHave, shareOut } from "@/lib/utils/shared-have";
import type { SharedLine } from "@/types/shared-projects";

/**
 * What she types for a supply that projects share. Each write holds the shared projects before it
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

async function holdSupply(
  tx: Prisma.TransactionClient,
  userId: string,
  sharedProjectsId: string,
  supply: Supply,
) {
  if (!(await holdSharedProjects(tx, userId, sharedProjectsId))) {
    throw new CannotShareError("Shared projects not found");
  }
  const shared = await getSupplyWithLines(tx, userId, sharedProjectsId, supply);
  if (!shared) throw new CannotShareError("That is no longer on the shared list. Reload the page.");
  return shared;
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
 */
export async function saveNeedForAll(
  tx: Prisma.TransactionClient,
  userId: string,
  groupId: string,
  { kind, supplyId }: Supply,
  typed: { need: number; against: number | null } | null,
): Promise<void> {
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
}
