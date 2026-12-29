import type { StitchTotal } from "@/lib/utils/size-category";
import type { Designer, ProjectStatus } from "@/generated/prisma/client";
import type { OptionalFocalPoint } from "@/types/focal-point";

export type SeriesDesigner = Pick<Designer, "id" | "name">;

export type SeriesProgress = {
  ownedCount: number;
  finishedCount: number;
  totalCount: number | null;
};

export type SeriesCoverChart = OptionalFocalPoint & {
  id: string;
  coverKey: string | null;
};

export type SeriesWithStats = {
  id: string;
  name: string;
  totalCount: number | null;
  /** Whoever designed the charts in it, worked out from them */
  designers: SeriesDesigner[];
  notes: string | null;
  progress: SeriesProgress;
  coverCharts: SeriesCoverChart[];
};

export type SeriesChart = OptionalFocalPoint & {
  id: string;
  name: string;
  designerName: string | null;
  coverThumbnailUrl: string | null;
  coverImageUrl: string | null;
  total: StitchTotal;
  status: ProjectStatus | null;
  stitchesCompleted: number;
};

export type SeriesDetail = Omit<SeriesWithStats, "coverCharts"> & {
  charts: SeriesChart[];
};

/** A chart outside the series being filled, with the series it would move from, if any */
export type ChartToAdd = {
  id: string;
  name: string;
  seriesName: string | null;
};
