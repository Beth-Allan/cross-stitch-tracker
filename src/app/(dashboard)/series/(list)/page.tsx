import { getSeriesWithStats } from "@/lib/actions/series-actions";
import { getPresignedImageUrls } from "@/lib/actions/storage/upload-actions";
import { SeriesList } from "@/components/features/series/series-list";

export default async function SeriesPage() {
  const series = await getSeriesWithStats();
  const imageUrls = await getPresignedImageUrls(
    series.flatMap((s) => s.coverCharts.map((c) => c.coverKey)),
  );
  return <SeriesList series={series} imageUrls={imageUrls} />;
}
