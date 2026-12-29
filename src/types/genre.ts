import type { StitchTotal } from "@/lib/utils/size-category";
import type { ProjectStatus } from "@/generated/prisma/client";
import type { OptionalFocalPoint } from "@/types/focal-point";

export type GenreWithStats = {
  id: string;
  name: string;
  chartCount: number;
};

export type GenreChart = OptionalFocalPoint & {
  id: string;
  name: string;
  coverThumbnailUrl: string | null;
  total: StitchTotal;
  status: ProjectStatus | null;
  stitchesCompleted: number;
};

export type GenreDetail = {
  id: string;
  name: string;
  chartCount: number;
  charts: GenreChart[];
};
