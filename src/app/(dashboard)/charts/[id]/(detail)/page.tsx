import { notFound } from "next/navigation";
import { getChart } from "@/lib/actions/chart-actions";
import { getPresignedImageUrls } from "@/lib/actions/storage/upload-actions";
import { getProjectSupplies } from "@/lib/actions/supply-actions";
import { getUnassignedFabrics } from "@/lib/actions/fabric-actions";
import {
  getSessionsForProject,
  getProjectSessionStats,
  getActiveProjectsForPicker,
} from "@/lib/actions/session-actions";
import { requireAuth } from "@/lib/auth-guard";
import { getProjectCompletionEstimate } from "@/lib/queries/stats/completion-estimates";
import { getSharedProjects } from "@/lib/queries/shared-projects";
import { getSharedSupplyList } from "@/lib/queries/shared-supply-list";
import { settled } from "@/lib/utils/settled";
import { fabricPickerOptions, piecesOf } from "@/lib/utils/shared-fabric";
import { FINISHED_STATUSES } from "@/lib/utils/series-progress";
import { chartTotalStitches } from "@/lib/utils/size-category";
import { ProjectDetailPage } from "@/components/features/charts/project-detail/project-detail-page";
import type { ChartWithProject } from "@/types/chart";
import type { FabricOption } from "@/components/features/supply-table";
import type { CompletionEstimate, CompletionEstimateState } from "@/types/stats";
import type {
  StitchSessionRow,
  ProjectSessionStats,
  ActiveProjectForPicker,
} from "@/types/session";

const NO_PROJECT_STATS: ProjectSessionStats = {
  totalStitches: 0,
  sessionsLogged: 0,
  avgPerSession: 0,
  activeSince: null,
};

/**
 * The query answers `null` for every project it cannot estimate. Only one still being stitched
 * towards a known total is short of sessions; for the rest there is nothing to work out.
 */
function completionEstimateState(
  chart: ChartWithProject,
  result: PromiseSettledResult<CompletionEstimate | null>,
): CompletionEstimateState {
  const estimate = settled(result, "completionEstimate", "chart-detail");
  if (estimate || !chart.project) return estimate;

  const { status, stitchesCompleted } = chart.project;
  if (
    FINISHED_STATUSES.has(status) ||
    stitchesCompleted >= chartTotalStitches(chart, chart.project)
  )
    return null;

  return result.status === "rejected" ? "failed" : "not-enough-logged";
}

export default async function ChartDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [user, chart] = await Promise.all([requireAuth(), getChart(id)]);
  if (!chart) notFound();

  const project = chart.project;
  const sharedWith = project?.groupId ? await getSharedProjects(user.id, project.groupId) : null;

  const [projectSupplies, sharedSupplies, imageUrls, projectsResult, projectData] =
    await Promise.all([
      project ? getProjectSupplies(project.id) : null,
      sharedWith ? getSharedSupplyList(user.id, sharedWith.id) : [],
      getPresignedImageUrls([
        chart.coverImageUrl,
        chart.coverThumbnailUrl,
        ...(project?.parts.flatMap((part) => [part.pictureKey, part.thumbnailKey]) ?? []),
        ...(sharedWith?.projects.map(({ coverKey }) => coverKey) ?? []),
      ]),
      getActiveProjectsForPicker(),
      project
        ? Promise.allSettled([
            getSessionsForProject(project.id),
            getProjectSessionStats(project.id),
            getUnassignedFabrics(project.id),
            getProjectCompletionEstimate(user.id, project.id),
          ])
        : null,
    ]);

  // A chart with no project has genuinely nothing logged; a chart whose queries failed has
  // null, so the tab says "couldn't load" instead of showing zeros Beth would read as real
  let sessions: StitchSessionRow[] | null = [];
  let sessionStats: ProjectSessionStats | null = NO_PROJECT_STATS;
  let fabricOptions: FabricOption[] | null = [];
  let completionEstimate: CompletionEstimateState = null;

  if (projectData) {
    const sessionsResult = settled(projectData[0], "projectSessions", "chart-detail");
    sessions =
      sessionsResult?.success && "sessions" in sessionsResult ? sessionsResult.sessions : null;

    const statsResult = settled(projectData[1], "projectSessionStats", "chart-detail");
    sessionStats = statsResult?.success && "stats" in statsResult ? statsResult.stats : null;

    const unassignedFabrics = settled(projectData[2], "unassignedFabrics", "chart-detail");
    fabricOptions =
      unassignedFabrics === null
        ? null
        : fabricPickerOptions({
            shared: piecesOf(sharedWith?.projects ?? []),
            spare: unassignedFabrics,
            label: ({ brand, name, count }) => `${brand} ${name} (${count}ct)`,
            projectId: project?.id,
          });

    completionEstimate = completionEstimateState(chart, projectData[3]);
  }

  const activeProjects: ActiveProjectForPicker[] =
    projectsResult.success && "projects" in projectsResult ? projectsResult.projects : [];

  // Resolve session photo keys to presigned URLs alongside cover images
  const sessionPhotoKeys = (sessions ?? []).filter((s) => s.photoKey).map((s) => s.photoKey);
  const allImageUrls =
    sessionPhotoKeys.length > 0
      ? { ...imageUrls, ...(await getPresignedImageUrls(sessionPhotoKeys)) }
      : imageUrls;

  return (
    <ProjectDetailPage
      chart={chart}
      imageUrls={allImageUrls}
      supplies={projectSupplies}
      sessions={sessions}
      sessionStats={sessionStats}
      activeProjects={activeProjects}
      completionEstimate={completionEstimate}
      fabricOptions={fabricOptions}
      sharedWith={sharedWith}
      sharedSupplies={sharedSupplies}
    />
  );
}
