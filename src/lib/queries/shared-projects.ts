import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { listCoverKey } from "@/lib/utils/cover-keys";
import { calculateProgressPercent } from "@/lib/utils/progress";
import { FINISHED_STATUSES } from "@/lib/utils/series-progress";
import { piecesOf } from "@/lib/utils/shared-fabric";
import { projectCount } from "@/lib/utils/shared-projects";
import {
  chartTotalStitches,
  PART_SIZE_SELECT,
  PROJECT_PARTS_SELECT,
} from "@/lib/utils/size-category";
import { stitchesOf } from "@/lib/utils/colour-stitches";
import { brandWithLine } from "@/lib/utils/supply-label";
import type {
  ProjectWithLines,
  SharedLine,
  SharedPiece,
  SharedProjects,
  SharedProjectsToJoin,
} from "@/types/shared-projects";

export const PIECE_SELECT = {
  id: true,
  name: true,
  count: true,
  type: true,
  shortestEdgeInches: true,
  longestEdgeInches: true,
  brand: { select: { name: true } },
  linkedProjects: {
    orderBy: [{ groupJoinedAt: { sort: "asc", nulls: "last" } }, { id: "asc" }],
    select: {
      id: true,
      overCount: true,
      chart: { select: { name: true, stitchesWide: true, stitchesHigh: true } },
    },
  },
} as const satisfies Prisma.FabricSelect;

/** A project's piece, or none when another user's project is on it: every other read hides it too. */
const herPiece = (userId: string) =>
  ({
    where: { linkedProjects: { every: { userId } } },
    select: PIECE_SELECT,
  }) as const satisfies Prisma.Project$fabricArgs;

export function sharedPiece({
  brand,
  linkedProjects,
  ...piece
}: Prisma.FabricGetPayload<{ select: typeof PIECE_SELECT }>): SharedPiece {
  return {
    ...piece,
    brand: brand.name,
    projects: linkedProjects.map(({ id, overCount, chart }) => ({ id, overCount, ...chart })),
  };
}

/** Her shared projects, or null when they are missing or someone else's. */
export async function getSharedProjects(
  userId: string,
  sharedProjectsId: string,
): Promise<SharedProjects | null> {
  const group = await prisma.projectGroup.findUnique({
    where: { id: sharedProjectsId, userId },
    select: {
      id: true,
      name: true,
      projects: {
        orderBy: [{ groupJoinedAt: "asc" }, { id: "asc" }],
        select: {
          id: true,
          status: true,
          stitchesCompleted: true,
          fabric: herPiece(userId),
          ...PROJECT_PARTS_SELECT,
          chart: {
            select: {
              id: true,
              name: true,
              coverImageUrl: true,
              coverThumbnailUrl: true,
              ...PART_SIZE_SELECT,
            },
          },
        },
      },
    },
  });
  if (!group) return null;

  return {
    id: group.id,
    name: group.name,
    projects: group.projects.map(({ chart, ...project }) => ({
      id: project.id,
      chartId: chart.id,
      name: chart.name,
      status: project.status,
      // Finished is finished, however little of it was logged, as on its gallery card
      percent: FINISHED_STATUSES.has(project.status)
        ? 100
        : calculateProgressPercent(project.stitchesCompleted, chartTotalStitches(chart, project)),
      coverKey: listCoverKey(chart),
      fabric: project.fabric && sharedPiece(project.fabric),
    })),
  };
}

/** The pieces these shared projects can go on: those any of them is on first, then her spare ones. */
export async function getPiecesFor(
  userId: string,
  sharedProjectsId: string,
): Promise<SharedPiece[]> {
  const isOnThem = { linkedProjects: { some: { userId, groupId: sharedProjectsId } } };
  const pieces = await prisma.fabric.findMany({
    where: {
      OR: [{ linkedProjects: { none: {} } }, isOnThem],
      NOT: { linkedProjects: { some: { userId: { not: userId } } } },
    },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    select: PIECE_SELECT,
  });
  const isSpare = (piece: (typeof pieces)[number]) => piece.linkedProjects.length === 0;

  return [...pieces.filter((piece) => !isSpare(piece)), ...pieces.filter(isSpare)].map(sharedPiece);
}

/** The shared projects she has, by name, for a chart she is adding to pick from, each with its fabric. */
export async function getSharedProjectsToJoin(userId: string): Promise<SharedProjectsToJoin[]> {
  const groups = await prisma.projectGroup.findMany({
    where: { userId },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    select: {
      id: true,
      name: true,
      projects: {
        orderBy: [{ groupJoinedAt: "asc" }, { id: "asc" }],
        select: { chart: { select: { name: true } }, fabric: herPiece(userId) },
      },
    },
  });

  return groups.map(({ id, name, projects }) => ({
    id,
    name,
    holds: projects.length === 1 ? projects[0].chart.name : projectCount(projects.length),
    pieces: piecesOf(projects.map(({ fabric }) => ({ fabric: fabric && sharedPiece(fabric) }))),
  }));
}

const LINE_SELECT = { id: true, quantityAcquired: true, notInUse: true } as const;
const BRAND_NAME = { select: { name: true } } as const;

/**
 * The projects in her shared projects, in the order they joined, each with every supply on its list,
 * ticked or not. Null when the shared projects are missing or someone else's.
 */
export async function getProjectsWithLines(
  db: Pick<Prisma.TransactionClient, "projectGroup">,
  userId: string,
  sharedProjectsId: string,
): Promise<ProjectWithLines[] | null> {
  const group = await db.projectGroup.findUnique({
    where: { id: sharedProjectsId, userId },
    select: {
      projects: {
        orderBy: [{ groupJoinedAt: "asc" }, { id: "asc" }],
        select: {
          id: true,
          chart: { select: { name: true } },
          fabric: { select: { id: true } },
          projectThreads: {
            select: {
              ...LINE_SELECT,
              stitchCount: true,
              isNeedOverridden: true,
              parts: { select: { stitchCount: true } },
              thread: {
                select: {
                  id: true,
                  colorCode: true,
                  colorName: true,
                  hexColor: true,
                  discontinued: true,
                  substituteNote: true,
                  brand: BRAND_NAME,
                  line: BRAND_NAME,
                },
              },
            },
          },
          projectBeads: {
            select: {
              ...LINE_SELECT,
              quantityRequired: true,
              parts: { select: { id: true } },
              bead: {
                select: {
                  id: true,
                  productCode: true,
                  colorName: true,
                  hexColor: true,
                  discontinued: true,
                  substituteNote: true,
                  brand: BRAND_NAME,
                  line: true,
                },
              },
            },
          },
          projectSpecialty: {
            select: {
              ...LINE_SELECT,
              quantityRequired: true,
              parts: { select: { id: true } },
              specialtyItem: {
                select: {
                  id: true,
                  productCode: true,
                  colorName: true,
                  hexColor: true,
                  brand: BRAND_NAME,
                },
              },
            },
          },
        },
      },
    },
  });
  if (!group) return null;

  return group.projects.map((project) => ({
    id: project.id,
    name: project.chart.name,
    hasFabric: project.fabric !== null,
    lines: [
      ...project.projectThreads.map(({ thread, ...line }) =>
        sharedLine(
          "thread",
          { ...line, hasTypedNeed: line.isNeedOverridden, hasStitches: stitchesOf(line) > 0 },
          {
            ...thread,
            code: thread.colorCode,
            brand: brandWithLine(thread.brand.name, thread.line.name),
          },
        ),
      ),
      ...project.projectBeads.map(({ bead, ...line }) =>
        sharedLine(
          "bead",
          { ...line, ...typedOnOther(line) },
          {
            ...bead,
            code: bead.productCode,
            brand: brandWithLine(bead.brand.name, bead.line),
          },
        ),
      ),
      ...project.projectSpecialty.map(({ specialtyItem, ...line }) =>
        sharedLine(
          "specialty",
          { ...line, ...typedOnOther(line) },
          {
            ...specialtyItem,
            code: specialtyItem.productCode,
            brand: specialtyItem.brand.name,
          },
        ),
      ),
    ],
  }));
}

/** A bead or specialty item has no stitches, and starts at a need of 1: any other is one she typed. */
const typedOnOther = ({ quantityRequired }: { quantityRequired: number }) => ({
  hasTypedNeed: quantityRequired !== 1,
  hasStitches: false,
});

function sharedLine(
  kind: SharedLine["kind"],
  line: {
    id: string;
    quantityAcquired: number;
    notInUse: boolean;
    hasTypedNeed: boolean;
    hasStitches: boolean;
    parts: unknown[];
  },
  supply: Pick<SharedLine, "code" | "hexColor" | "brand" | "discontinued" | "substituteNote"> & {
    id: string;
    colorName: string;
  },
): SharedLine {
  return {
    id: line.id,
    kind,
    supplyId: supply.id,
    label: `${supply.brand} ${supply.code}`,
    brand: supply.brand,
    name: supply.colorName,
    code: supply.code,
    hexColor: supply.hexColor,
    discontinued: supply.discontinued,
    substituteNote: supply.substituteNote,
    inHand: line.quantityAcquired,
    notInUse: line.notInUse,
    hasTypedNeed: line.hasTypedNeed,
    hasStitches: line.hasStitches,
    isOnParts: line.parts.length > 0,
  };
}
