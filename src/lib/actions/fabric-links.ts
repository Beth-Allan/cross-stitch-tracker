import type { Prisma } from "@/generated/prisma/client";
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

/**
 * Throws unless the piece is hers and free to join `projectId`: spare, already on that project, or
 * with one it shares with on it. A piece on any other of her projects is refused rather than moved: a
 * form left open from before the move would otherwise take it, and the project it left would keep
 * figures worked out for it.
 */
export async function assertFabricCanLink(
  tx: Prisma.TransactionClient,
  fabricId: string,
  userId: string,
  projectId: string,
): Promise<void> {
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
  const others = piece.linkedProjects.filter(({ id }) => id !== projectId);
  const sharesWithOne = others.some(({ group }) => group && group.projects.length > 0);
  if (others.length > 0 && !sharesWithOne) {
    throw new FabricLinkError(FABRIC_ALREADY_LINKED);
  }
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
