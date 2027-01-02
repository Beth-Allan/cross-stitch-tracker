import type { Prisma } from "@/generated/prisma/client";
import { getProjectsWithLines } from "@/lib/queries/shared-projects";
import { lineFor, whoTakesOver } from "@/lib/utils/shared-lines";
import { ONLY_ONE_LEFT, whyCannotShare } from "@/lib/utils/shared-projects";
import type { ProjectWithLines, SharedLine } from "@/types/shared-projects";

/**
 * Who is in which shared projects. Every write here holds the projects first and the shared projects
 * second, so two of them can only wait for each other, never lock against each other. It lives outside
 * the action files because an export from one of those is an address anyone can call.
 */

/** Thrown inside a transaction so it rolls back. The message is one to show her. */
export class CannotShareError extends Error {}

/**
 * Makes a second write to the same shared projects wait. False when they are gone or not hers.
 *
 * Safe as raw SQL: both ids are bound parameters, and the query itself asks that they are hers.
 */
export async function holdSharedProjects(
  tx: Prisma.TransactionClient,
  userId: string,
  sharedProjectsId: string,
): Promise<boolean> {
  const held = await tx.$queryRaw<unknown[]>`
    SELECT "id" FROM "ProjectGroup"
    WHERE "id" = ${sharedProjectsId} AND "userId" = ${userId} FOR NO KEY UPDATE`;
  return held.length > 0;
}

/**
 * Holds her projects, so a chart cannot be ticked as a kit while its project joins, and refuses
 * unless every one of them can share.
 *
 * Safe as raw SQL: every id is a bound parameter, and only her own projects are held.
 */
async function holdProjectsThatCanShare(
  tx: Prisma.TransactionClient,
  userId: string,
  projectIds: string[],
) {
  await tx.$queryRaw`
    SELECT "id" FROM "Project"
    WHERE "id" = ANY(${projectIds}) AND "userId" = ${userId} ORDER BY "id" FOR NO KEY UPDATE`;
  const projects = await tx.project.findMany({
    where: { id: { in: projectIds }, userId },
    select: { chart: { select: { isFormalKit: true } }, group: { select: { name: true } } },
  });
  if (projects.length !== projectIds.length) throw new CannotShareError("Project not found");

  for (const { chart, group } of projects) {
    const whyNot = whyCannotShare({
      isFormalKit: chart.isFormalKit,
      sharedIn: group?.name ?? null,
    });
    if (whyNot) throw new CannotShareError(whyNot);
  }
}

/**
 * Puts projects in, in the order given, after any already there. `groupId` is written rather than
 * connected: a connect would copy the owner across too, and take another user's project.
 */
async function join(tx: Prisma.TransactionClient, sharedProjectsId: string, projectIds: string[]) {
  const { _max } = await tx.project.aggregate({
    where: { groupId: sharedProjectsId },
    _max: { groupJoinedAt: true },
  });
  const first = Math.max(Date.now(), (_max.groupJoinedAt?.getTime() ?? 0) + 1);
  for (const [index, id] of projectIds.entries()) {
    await tx.project.update({
      where: { id },
      data: { groupId: sharedProjectsId, groupJoinedAt: new Date(first + index) },
      select: { id: true },
    });
  }
}

/** Starts shared projects holding these, and answers with their id. No supply line is written. */
export async function startWith(
  tx: Prisma.TransactionClient,
  userId: string,
  { name, projectIds }: { name: string; projectIds: string[] },
): Promise<string> {
  await holdProjectsThatCanShare(tx, userId, projectIds);
  const { id } = await tx.projectGroup.create({ data: { userId, name }, select: { id: true } });
  await join(tx, id, projectIds);
  return id;
}

/** Adds these to shared projects she has. No supply line is written. */
export async function addTo(
  tx: Prisma.TransactionClient,
  userId: string,
  { sharedProjectsId, projectIds }: { sharedProjectsId: string; projectIds: string[] },
): Promise<void> {
  await holdProjectsThatCanShare(tx, userId, projectIds);
  if (!(await holdSharedProjects(tx, userId, sharedProjectsId))) {
    throw new CannotShareError("Shared projects not found");
  }
  await join(tx, sharedProjectsId, projectIds);
}

/**
 * Runs the write that deletes a project, and deletes its shared projects when it was the last one in.
 * What its unticked lines hold stays with the others, as when it is taken out. The caller already
 * holds the project.
 */
export async function deletingOne(
  tx: Prisma.TransactionClient,
  userId: string,
  { sharedProjectsId, projectId }: { sharedProjectsId: string; projectId: string },
  write: () => Promise<unknown>,
): Promise<void> {
  await holdSharedProjects(tx, userId, sharedProjectsId);
  const projects = (await getProjectsWithLines(tx, userId, sharedProjectsId)) ?? [];
  const leaving = projects.filter(({ id }) => id === projectId);
  const staying = projects.filter(({ id }) => id !== projectId);
  if (staying.length > 0) await clearUntickedLines(tx, { leaving, staying });
  await write();
  await tx.projectGroup.deleteMany({
    where: { id: sharedProjectsId, userId, projects: { none: {} } },
  });
  await forgetUnlistedNeeds(tx, sharedProjectsId);
}

/** Runs a write that removes supply lines from a project that shares. */
export async function removingLines(
  tx: Prisma.TransactionClient,
  userId: string,
  sharedProjectsId: string,
  write: () => Promise<unknown>,
): Promise<void> {
  await holdSharedProjects(tx, userId, sharedProjectsId);
  await write();
  await forgetUnlistedNeeds(tx, sharedProjectsId);
}

/** Drops each need she typed for a supply that none of these projects lists any more, ticked or not. */
async function forgetUnlistedNeeds(tx: Prisma.TransactionClient, groupId: string) {
  const none = { none: { project: { groupId } } };
  await tx.projectGroupThread.deleteMany({ where: { groupId, thread: { projectThreads: none } } });
  await tx.projectGroupBead.deleteMany({ where: { groupId, bead: { projectBeads: none } } });
  await tx.projectGroupSpecialty.deleteMany({
    where: { groupId, specialtyItem: { projectSpecialty: none } },
  });
}

/** Removes a supply's line, and answers with what it held at that moment. */
async function removeLine(
  tx: Prisma.TransactionClient,
  { kind, id }: Pick<SharedLine, "kind" | "id">,
): Promise<number> {
  const removed = { where: { id }, select: { quantityAcquired: true } };
  const { quantityAcquired } =
    kind === "thread"
      ? await tx.projectThread.delete(removed)
      : kind === "bead"
        ? await tx.projectBead.delete(removed)
        : await tx.projectSpecialty.delete(removed);
  return quantityAcquired;
}

/**
 * Takes a supply off one project that shares it. What its line holds stays with the others that list
 * it, since a have is all of theirs, and goes only with the last line.
 */
export async function removeFromOne(
  tx: Prisma.TransactionClient,
  userId: string,
  sharedProjectsId: string,
  removed: Pick<SharedLine, "kind" | "id">,
): Promise<void> {
  await holdSharedProjects(tx, userId, sharedProjectsId);
  const projects = (await getProjectsWithLines(tx, userId, sharedProjectsId)) ?? [];
  const isRemoved = ({ kind, id }: SharedLine) => kind === removed.kind && id === removed.id;
  const line = projects.flatMap(({ lines }) => lines).find(isRemoved);

  const inHand = await removeLine(tx, removed);
  if (line && inHand > 0) {
    const others = projects.filter(
      (project) => !project.lines.some(isRemoved) && lineFor(project, line),
    );
    const takesOver = whoTakesOver(line, { leaving: [], staying: others });
    if (takesOver) await giveTo(tx, takesOver.id, line, inHand);
  }
  await forgetUnlistedNeeds(tx, sharedProjectsId);
}

/** Adds to what a project has of a supply, on a new unticked line where it lists none. */
async function giveTo(
  tx: Prisma.TransactionClient,
  projectId: string,
  { kind, supplyId }: SharedLine,
  inHand: number,
) {
  const update = { quantityAcquired: { increment: inHand } };
  const create = { projectId, quantityAcquired: inHand, notInUse: true };
  if (kind === "thread") {
    await tx.projectThread.upsert({
      where: { projectId_threadId: { projectId, threadId: supplyId } },
      update,
      create: { ...create, threadId: supplyId },
    });
  } else if (kind === "bead") {
    await tx.projectBead.upsert({
      where: { projectId_beadId: { projectId, beadId: supplyId } },
      update,
      create: { ...create, beadId: supplyId },
    });
  } else {
    await tx.projectSpecialty.upsert({
      where: { projectId_specialtyItemId: { projectId, specialtyItemId: supplyId } },
      update,
      create: { ...create, specialtyItemId: supplyId },
    });
  }
}

/**
 * Takes the unticked lines off projects that will share no longer, since one that shares with
 * nothing has no line it does not use. What they hold goes to whoever takes it over, and a colour
 * only they listed stays on the list of those still sharing.
 */
async function clearUntickedLines(
  tx: Prisma.TransactionClient,
  projects: { leaving: ProjectWithLines[]; staying: ProjectWithLines[] },
) {
  const unticked = projects.leaving.flatMap(({ lines }) => lines.filter((line) => line.notInUse));
  for (const line of unticked) {
    const inHand = await removeLine(tx, line);
    const isStillListed = projects.staying.some((project) => lineFor(project, line));
    const takesOver = whoTakesOver(line, projects);
    if (takesOver && (inHand > 0 || !isStillListed)) {
      await giveTo(tx, takesOver.id, line, inHand);
    }
  }
}

/**
 * Takes one project out of shared projects. Refuses the only one left: that ends sharing, which
 * `stopSharingAll` does, and its box names the skeins that nobody would take over.
 */
export async function takeOut(
  tx: Prisma.TransactionClient,
  userId: string,
  { sharedProjectsId, projectId }: { sharedProjectsId: string; projectId: string },
): Promise<void> {
  // Safe as raw SQL: every id is a bound parameter, and only her own project is held
  await tx.$queryRaw`
    SELECT "id" FROM "Project"
    WHERE "id" = ${projectId} AND "userId" = ${userId} FOR NO KEY UPDATE`;
  await holdSharedProjects(tx, userId, sharedProjectsId);

  const projects = await getProjectsWithLines(tx, userId, sharedProjectsId);
  if (!projects) throw new CannotShareError("Shared projects not found");
  const leaving = projects.filter(({ id }) => id === projectId);
  if (leaving.length === 0) throw new CannotShareError("Project not found");
  const staying = projects.filter(({ id }) => id !== projectId);
  if (staying.length === 0) throw new CannotShareError(ONLY_ONE_LEFT);

  await clearUntickedLines(tx, { leaving, staying });
  await tx.project.update({
    where: { id: projectId },
    data: { groupId: null, groupJoinedAt: null },
    select: { id: true },
  });
  await forgetUnlistedNeeds(tx, sharedProjectsId);
}

/** Stops sharing for every project in them, and deletes the shared projects. */
export async function stopSharingAll(
  tx: Prisma.TransactionClient,
  userId: string,
  sharedProjectsId: string,
): Promise<void> {
  // Safe as raw SQL: every id is a bound parameter, and only her own projects are held
  await tx.$queryRaw`
    SELECT "id" FROM "Project"
    WHERE "groupId" = ${sharedProjectsId} AND "userId" = ${userId}
    ORDER BY "id" FOR NO KEY UPDATE`;
  await holdSharedProjects(tx, userId, sharedProjectsId);

  const projects = await getProjectsWithLines(tx, userId, sharedProjectsId);
  if (!projects) throw new CannotShareError("Shared projects not found");

  await clearUntickedLines(tx, { leaving: projects, staying: [] });
  // The delete would clear `groupId` alone, and a join time left behind still sorts a piece's projects
  await tx.project.updateMany({
    where: { groupId: sharedProjectsId, userId },
    data: { groupId: null, groupJoinedAt: null },
  });
  await tx.projectGroup.delete({ where: { id: sharedProjectsId, userId } });
}
