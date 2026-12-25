import { getMainDashboardData } from "@/lib/actions/dashboard-actions";
import { getProjectDashboardData } from "@/lib/actions/project-dashboard-actions";
import { getChartsForGallery } from "@/lib/actions/chart-actions";
import { getPresignedImageUrls } from "@/lib/actions/storage/upload-actions";
import { transformToGalleryCard } from "@/components/features/gallery/gallery-utils";
import { DashboardTabs } from "@/components/features/dashboard/dashboard-tabs";
import { MainDashboard } from "@/components/features/dashboard/main-dashboard";
import { ProjectDashboard } from "@/components/features/dashboard/project-dashboard";

export default async function DashboardRoute() {
  // Independent data-fetching functions, fetched via Promise.all()
  const [mainData, projectData, charts] = await Promise.all([
    getMainDashboardData(),
    getProjectDashboardData(),
    getChartsForGallery(),
  ]);

  // Transform Start Next charts to GalleryCardData for GalleryCard reuse
  // Build lookup preserving the order from startNextProjects
  const startNextChartIds = new Set(mainData.startNextProjects.map((p) => p.chartId));
  const startNextChartsMap = new Map(
    charts.filter((c) => startNextChartIds.has(c.id)).map((c) => [c.id, c]),
  );

  // Collect all image keys from both dashboards (only Start Next charts, not all gallery)
  const imageKeys = [
    ...mainData.currentlyStitching.map((p) => p.coverThumbnailUrl),
    ...mainData.startNextProjects.map((p) => p.coverThumbnailUrl),
    ...mainData.startNextProjects.map((p) => p.coverImageUrl),
    mainData.spotlightProject?.coverThumbnailUrl,
    mainData.spotlightProject?.coverImageUrl,
    ...mainData.buriedTreasures.map((t) => t.coverThumbnailUrl),
    ...projectData.progressBuckets.flatMap((b) => b.projects.map((p) => p.coverThumbnailUrl)),
    ...projectData.finishedProjects.map((p) => p.coverThumbnailUrl),
    ...[...startNextChartsMap.values()].flatMap((c) => [c.coverImageUrl, c.coverThumbnailUrl]),
  ];

  const imageUrls = await getPresignedImageUrls(imageKeys);

  // Preserve Start Next ordering from the server action
  const startNextCards = mainData.startNextProjects
    .map((p) => startNextChartsMap.get(p.chartId))
    .filter((c): c is NonNullable<typeof c> => Boolean(c))
    .map((c) => transformToGalleryCard(c, imageUrls));

  return (
    <DashboardTabs
      libraryContent={
        <MainDashboard data={mainData} startNextCards={startNextCards} imageUrls={imageUrls} />
      }
      progressContent={<ProjectDashboard data={projectData} imageUrls={imageUrls} />}
    />
  );
}
