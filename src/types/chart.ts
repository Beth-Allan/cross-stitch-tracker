import type { StitchedPart } from "@/lib/utils/logging-parts";
import type { PartOut } from "@/lib/utils/parts-out";
import type { ProjectSupplies } from "@/types/supplies";
import type {
  Chart,
  ChartFile,
  Project,
  ProjectPart,
  ProjectStatus,
  Designer,
  Fabric,
  FabricBrand,
  Genre,
  StorageLocation,
  StitchingApp,
} from "@/generated/prisma/client";

export type PartData = StitchedPart &
  Pick<
    ProjectPart,
    "finishDate" | "stitchCount" | "stitchesWide" | "stitchesHigh" | "pictureKey" | "thumbnailKey"
  > & {
    /** What its sessions gave it (`loadPartStitches`) */
    stitched: number;
    /** What it counts beyond them now that it is finished (`partTopUps`), 0 when nothing */
    untracked: number;
    /** The day it counts as finished, null while it is not (`finishDay`) */
    finishDay: string | null;
    /** The project's colours it uses, by their rows on the project's supply list */
    colourIds: string[];
    /** The stitches of those threads whose count she has for this part, by the same rows */
    colourStitches: Record<string, number>;
  };

export type ProjectWithRelations = Project & {
  storageLocation: Pick<StorageLocation, "id" | "name"> | null;
  stitchingApp: Pick<StitchingApp, "id" | "name"> | null;
  fabric: (Fabric & { brand: FabricBrand }) | null;
  parts: PartData[];
};

export type ChartFileData = Pick<
  ChartFile,
  "id" | "url" | "filename" | "mimeType" | "fileSize" | "label" | "notes" | "createdAt" | "partId"
>;

export type ChartWithProject = Chart & {
  project: ProjectWithRelations | null;
  designer: Designer | null;
  series: { id: string; name: string; totalCount: number | null } | null;
  genres: Genre[];
  files: ChartFileData[];
};

// ─── Gallery Query Types ────────────────────────────────────────────────────

export type GalleryProjectData = {
  id: string;
  status: ProjectStatus;
  wantToStartNext: boolean;
  kitUpFirst: boolean;
  stitchesCompleted: number;
  startDate: Date | null;
  finishDate: Date | null;
  ffoDate: Date | null;
  fabric: { id: string } | null;
  group: { name: string } | null;
  partsExpected: number | null;
  parts: PartOut[];
  _count: { parts: number }; // The finished ones: FINISHED_PARTS_COUNT
  supplies: ProjectSupplies;
};

export type GalleryChartData = Chart & {
  project: GalleryProjectData | null;
  designer: Designer | null;
  genres: Genre[];
  series: { id: string; name: string } | null;
  _count?: { files: number };
};
