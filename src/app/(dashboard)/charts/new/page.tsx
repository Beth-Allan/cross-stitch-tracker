import { getDesigners } from "@/lib/actions/designer-actions";
import { getGenres } from "@/lib/actions/genre-actions";
import { getStorageLocationsWithStats } from "@/lib/actions/storage-location-actions";
import { getStitchingAppsWithStats } from "@/lib/actions/stitching-app-actions";
import { getUnassignedFabrics } from "@/lib/actions/fabric-actions";
import { getSeriesWithStats } from "@/lib/actions/series-actions";
import { requireAuth } from "@/lib/auth-guard";
import { getSharedProjectsToJoin } from "@/lib/queries/shared-projects";
import { ChartMergedForm } from "@/components/features/charts/chart-merged-form";

export default async function NewChartPage() {
  const user = await requireAuth();
  const [
    designers,
    genres,
    storageLocations,
    stitchingApps,
    unassignedFabrics,
    series,
    sharedProjects,
  ] = await Promise.all([
    getDesigners(),
    getGenres(),
    getStorageLocationsWithStats(),
    getStitchingAppsWithStats(),
    getUnassignedFabrics(),
    getSeriesWithStats(),
    getSharedProjectsToJoin(user.id),
  ]);

  return (
    <ChartMergedForm
      designers={designers}
      genres={genres}
      storageLocations={storageLocations}
      stitchingApps={stitchingApps}
      unassignedFabrics={unassignedFabrics}
      series={series}
      sharedProjects={sharedProjects}
    />
  );
}
