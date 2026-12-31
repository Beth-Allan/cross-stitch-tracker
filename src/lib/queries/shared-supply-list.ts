import { prisma } from "@/lib/db";
import { getSharedFigures } from "@/lib/queries/shared-figures";
import { getProjectsWithLines } from "@/lib/queries/shared-projects";
import { inOrder, lineFor } from "@/lib/utils/shared-lines";
import type { ProjectWithLines, SharedSupplyRow } from "@/types/shared-projects";

/** The one supply list these projects share, or nothing when they are missing or someone else's. */
export async function getSharedSupplyList(
  userId: string,
  sharedProjectsId: string,
): Promise<SharedSupplyRow[]> {
  const [projects, allFigures] = await Promise.all([
    getProjectsWithLines(prisma, userId, sharedProjectsId),
    getSharedFigures(prisma, userId, [sharedProjectsId]),
  ]);
  if (!projects) return [];

  const figures = allFigures.get(sharedProjectsId) ?? [];
  const nameOf = (projectId: string) => projects.find(({ id }) => id === projectId)?.name ?? "";
  const lines = inOrder(projects.flatMap((project) => project.lines));

  return figures
    .flatMap((supply) => {
      const index = lines.findIndex(
        ({ kind, supplyId }) => kind === supply.kind && supplyId === supply.supplyId,
      );
      // The two reads run side by side, so a line removed between them is in only one
      return index === -1 ? [] : [{ index, supply, line: lines[index] }];
    })
    .toSorted((a, b) => a.index - b.index)
    .map(({ supply, line }) => {
      const all = projects.flatMap((project) => lineFor(project, line) ?? []);
      const usedBy = projects.filter((project) => lineFor(project, line)?.notInUse === false);
      return {
        ...supply,
        brand: line.brand,
        code: line.code,
        name: line.name,
        hexColor: line.hexColor,
        discontinued: line.discontinued,
        substituteNote: line.substituteNote,
        usedBy: inWords(usedBy, projects.length),
        isUsed: usedBy.length > 0,
        joinedSince: supply.joinedSince.map(nameOf),
        soFar: supply.soFar.map(({ projectId, reason }) =>
          projects.length === 1 ? reason : `${nameOf(projectId)}: ${reason}`,
        ),
        removing: {
          from: usedBy.map(({ name }) => name),
          need: supply.typed !== null || all.some(({ hasTypedNeed }) => hasTypedNeed),
          stitches: all.some(({ hasStitches }) => hasStitches),
          parts: all.some(({ isOnParts }) => isOnParts),
        },
      };
    });
}

function inWords(usedBy: ProjectWithLines[], outOf: number): string {
  if (usedBy.length === 0) return "Not in any project";
  if (usedBy.length === outOf && outOf > 1) return `All ${outOf}`;
  return usedBy.map(({ name }) => name).join(" · ");
}
