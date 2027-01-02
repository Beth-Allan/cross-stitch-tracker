import type { Prisma } from "@/generated/prisma/client";
import { holdProject } from "@/lib/actions/project-progress";
import { prisma } from "@/lib/db";
import { FABRIC_ALREADY_LINKED, PROJECT_HAS_FABRIC } from "@/lib/utils/action-errors";

/**
 * Who may join a piece of fabric: one piece to a project, and a piece another project is on is
 * refused, unless the two are shared projects together. The link sits on the project
 * (`Project.fabricId`), where the database would let any piece hold several and would let one piece
 * silently replace another, so each writer asks here first.
 *
 * It lives outside the action files because an export from one of those is an address anyone can
 * call.
 */

/** Thrown inside a transaction so it rolls back, then returned as its own message. */
export class FabricLinkError extends Error {}

/**
 * Makes a second write to the same piece wait for this one to finish, so two projects cannot both
 * find it free. A writer that holds projects too (`holdProject`) holds them first, always, so two
 * saves can only wait for each other, never lock.
 *
 * Safe as raw SQL: the id is a bound parameter, and it changes nothing.
 */
export async function holdFabric(
  tx: Pick<Prisma.TransactionClient, "$queryRaw">,
  fabricId: string,
): Promise<void> {
  await tx.$queryRaw`SELECT "id" FROM "Fabric" WHERE "id" = ${fabricId} FOR NO KEY UPDATE`;
}

/** A piece has no owner of its own: it is another user's when a project of theirs is on it. */
export function isAnotherUsers(projectsOnIt: { userId: string }[], userId: string): boolean {
  return projectsOnIt.some((project) => project.userId !== userId);
}

const WHO_IS_ON_IT = {
  count: true,
  linkedProjects: { select: { id: true, userId: true, chartId: true } },
} as const satisfies Prisma.FabricSelect;

/** A piece as it stands while it and every project on it are held. */
type HeldPiece = Prisma.FabricGetPayload<{ select: typeof WHO_IS_ON_IT }>;

/**
 * Runs a write to a piece with the piece, every project on it and the one joining it held, and hands
 * the write the piece as read once they are. Null is a piece that is gone. Throws when it is another
 * user's.
 *
 * Projects are held before the piece (`holdFabric`), so who to hold comes from a look made before the
 * transaction. One that joined since is found only once the piece is held, too late to hold it in
 * order, so nothing is written and it starts again holding that one too. Each start holds at least
 * one more of her projects, so it ends.
 */
export async function writeHoldingPiece<Result>(
  { fabricId, userId, joiningId }: { fabricId: string; userId: string; joiningId?: string | null },
  write: (tx: Prisma.TransactionClient, piece: HeldPiece | null) => Promise<Result>,
): Promise<Result> {
  const look = await prisma.fabric.findUnique({
    where: { id: fabricId },
    select: { linkedProjects: { where: { userId }, select: { id: true } } },
  });
  const toHold = new Set(look?.linkedProjects.map(({ id }) => id));
  if (joiningId) toHold.add(joiningId);

  for (;;) {
    const attempt = await prisma.$transaction(async (tx) => {
      for (const projectId of [...toHold].sort()) await holdProject(tx, projectId);
      await holdFabric(tx, fabricId);
      const piece = await tx.fabric.findUnique({ where: { id: fabricId }, select: WHO_IS_ON_IT });
      const isOn = piece?.linkedProjects ?? [];
      if (isAnotherUsers(isOn, userId)) throw new FabricLinkError("Fabric not found");

      const joinedSince = isOn.filter(({ id }) => !toHold.has(id));
      if (joinedSince.length > 0) return { joinedSince };
      return { result: await write(tx, piece) };
    });
    if (!attempt.joinedSince) return attempt.result;
    for (const { id } of attempt.joinedSince) toHold.add(id);
  }
}

/**
 * Throws unless the piece is hers and free to join `projectId`: spare, already on that project, or
 * with one it shares with on it. A piece on any other of her projects is refused rather than moved: a
 * form left open from before the move would otherwise take it, and the project it left would keep
 * figures worked out for it. Answers whether the project is on the piece already.
 */
export async function assertFabricCanLink(
  tx: Prisma.TransactionClient,
  fabricId: string,
  userId: string,
  projectId: string,
): Promise<{ isAlreadyOn: boolean }> {
  await holdFabric(tx, fabricId);
  const piece = await tx.fabric.findUnique({
    where: { id: fabricId },
    select: {
      linkedProjects: {
        select: {
          id: true,
          userId: true,
          group: { select: { projects: { where: { id: projectId }, select: { id: true } } } },
        },
      },
    },
  });
  if (!piece || isAnotherUsers(piece.linkedProjects, userId)) {
    throw new Error("Fabric not found");
  }
  const isAlreadyOn = piece.linkedProjects.some(({ id }) => id === projectId);
  const isFree =
    isAlreadyOn ||
    piece.linkedProjects.length === 0 ||
    piece.linkedProjects.some(({ group }) => group && group.projects.length > 0);
  if (!isFree) throw new FabricLinkError(FABRIC_ALREADY_LINKED);
  return { isAlreadyOn };
}

/**
 * Holds a piece, and throws unless it is hers and free to join these shared projects: spare, or with
 * one of them on it already. A project that has left them keeps its piece, so it may be on it too.
 */
export async function assertFabricCanBeShared(
  tx: Prisma.TransactionClient,
  fabricId: string,
  userId: string,
  sharedProjectsId: string,
): Promise<void> {
  await holdFabric(tx, fabricId);
  const piece = await tx.fabric.findUnique({
    where: { id: fabricId },
    select: { linkedProjects: { select: { userId: true, groupId: true } } },
  });
  if (!piece || isAnotherUsers(piece.linkedProjects, userId)) {
    throw new FabricLinkError("Fabric not found");
  }
  const isFree =
    piece.linkedProjects.length === 0 ||
    piece.linkedProjects.some(({ groupId }) => groupId === sharedProjectsId);
  if (!isFree) throw new FabricLinkError(FABRIC_ALREADY_LINKED);
}

/**
 * Puts a piece on a project for the fabric form, which never replaces a project's piece with
 * another: it throws instead. The check is part of the write, so two saves cannot both pass it.
 */
export async function linkUnlessProjectHasFabric(
  tx: Prisma.TransactionClient,
  fabricId: string,
  projectId: string,
): Promise<void> {
  const { count } = await tx.project.updateMany({
    where: { id: projectId, OR: [{ fabricId: null }, { fabricId }] },
    data: { fabricId },
  });
  if (count === 0) throw new FabricLinkError(PROJECT_HAS_FABRIC);
}
