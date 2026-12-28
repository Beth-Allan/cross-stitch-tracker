import { getDesigners } from "@/lib/actions/designer-actions";
import { getSeriesWithStats } from "@/lib/actions/series-actions";
import { getPresignedImageUrls } from "@/lib/actions/storage/upload-actions";
import { SeriesList } from "@/components/features/series/series-list";

export default async function SeriesPage() {
  const [series, designers] = await Promise.all([getSeriesWithStats(), getDesigners()]);
  const imageUrls = await getPresignedImageUrls(
    series.flatMap((s) => s.coverCharts.map((c) => c.coverKey)),
  );
  return <SeriesList series={series} designers={designers} imageUrls={imageUrls} />;
}
