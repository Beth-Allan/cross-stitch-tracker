import { cache } from "react";
import { prisma } from "@/lib/db";

/**
 * The project when it is the user's own, else null. Every read of one project's data checks its
 * owner, because a server action can be called on its own; `cache` lets one page's several reads
 * share a single lookup. The chart's name comes with it for the session list, whose rows all
 * belong to the one project. Not for a write, which reads the project afresh.
 */
export const findOwnedProject = cache(
  async (projectId: string, userId: string): Promise<{ chartName: string } | null> => {
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { userId: true, chart: { select: { name: true } } },
    });
    return project?.userId === userId ? { chartName: project.chart.name } : null;
  },
);
