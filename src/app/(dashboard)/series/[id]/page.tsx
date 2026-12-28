import { notFound } from "next/navigation";
import { getDesigners } from "@/lib/actions/designer-actions";
import { getSeriesDetail } from "@/lib/actions/series-actions";
import { getPresignedImageUrls } from "@/lib/actions/storage/upload-actions";
import { listCoverKey } from "@/lib/utils/cover-keys";
import { SeriesDetail } from "@/components/features/series/series-detail";

export default async function SeriesDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [series, designers] = await Promise.all([getSeriesDetail(id), getDesigners()]);
  if (!series) notFound();

  const imageUrls = await getPresignedImageUrls(series.charts.map(listCoverKey));

  return <SeriesDetail series={series} designers={designers} imageUrls={imageUrls} />;
}
