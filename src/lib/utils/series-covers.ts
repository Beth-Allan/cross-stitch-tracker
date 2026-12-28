import { listCoverKey } from "@/lib/utils/cover-keys";
import { mapFocalPoint } from "@/types/focal-point";
import type { SeriesCoverChart } from "@/types/series";

const COVERS_SHOWN = 4;

type ChartWithCover = {
  id: string;
  coverThumbnailUrl: string | null;
  coverImageUrl: string | null;
  focalPointX: number | null;
  focalPointY: number | null;
};

/**
 * The charts whose covers stand for a series on its card. Charts with a cover come first, so a
 * series is not shown as blanks while it has pictures; otherwise the given order is kept.
 */
export function pickCoverCharts(charts: ChartWithCover[]): SeriesCoverChart[] {
  const withKeys = charts.map((chart) => ({
    id: chart.id,
    coverKey: listCoverKey(chart),
    ...mapFocalPoint(chart.focalPointX, chart.focalPointY),
  }));
  return [
    ...withKeys.filter((chart) => chart.coverKey !== null),
    ...withKeys.filter((chart) => chart.coverKey === null),
  ].slice(0, COVERS_SHOWN);
}
