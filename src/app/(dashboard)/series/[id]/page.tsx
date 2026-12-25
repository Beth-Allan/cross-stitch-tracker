import { notFound } from "next/navigation";
import { getSeriesDetail } from "@/lib/actions/series-actions";
import { getPresignedImageUrls } from "@/lib/actions/storage/upload-actions";
import { listCoverKey } from "@/lib/utils/cover-keys";
import { SeriesDetail } from "@/components/features/series/series-detail";

export default async function SeriesDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const series = await getSeriesDetail(id);
  if (!series) notFound();

  const imageUrls = await getPresignedImageUrls(series.charts.map(listCoverKey));

  return <SeriesDetail series={series} imageUrls={imageUrls} />;
}
