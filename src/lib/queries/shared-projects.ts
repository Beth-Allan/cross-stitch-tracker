import { prisma } from "@/lib/db";
import { listCoverKey } from "@/lib/utils/cover-keys";
import { calculateProgressPercent } from "@/lib/utils/progress";
import { FINISHED_STATUSES } from "@/lib/utils/series-progress";
import { projectCount } from "@/lib/utils/shared-projects";
import {
  chartTotalStitches,
  PART_SIZE_SELECT,
  PROJECT_PARTS_SELECT,
} from "@/lib/utils/size-category";
import type { SharedProjects, SharedProjectsToJoin } from "@/types/shared-projects";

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
    })),
  };
}

/** The shared projects she has, by name, for a chart she is adding to pick from. */
export async function getSharedProjectsToJoin(userId: string): Promise<SharedProjectsToJoin[]> {
  const groups = await prisma.projectGroup.findMany({
    where: { userId },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    select: {
      id: true,
      name: true,
      projects: { select: { chart: { select: { name: true } } } },
    },
  });

  return groups.map(({ id, name, projects }) => ({
    id,
    name,
    holds: projects.length === 1 ? projects[0].chart.name : projectCount(projects.length),
  }));
}
