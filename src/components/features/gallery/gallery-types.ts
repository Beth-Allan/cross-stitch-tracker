import type { ProjectStatus } from "@/generated/prisma/client";
import type { PartsOut } from "@/lib/utils/parts-out";
import type { SizeCategory } from "@/lib/utils/size-category";
import type { OptionalFocalPoint } from "@/types/focal-point";

// Re-export for convenience
export type { ProjectStatus } from "@/generated/prisma/client";
export type { SizeCategory } from "@/lib/utils/size-category";

export type StatusGroup = "wip" | "unstarted" | "finished";

export type KittingItemStatus = "fulfilled" | "partial" | "needed" | "not-applicable";

export const VIEW_MODES = ["gallery", "list", "table"] as const;
export type ViewMode = (typeof VIEW_MODES)[number];

export const SORT_FIELDS = [
  "dateAdded",
  "name",
  "designer",
  "status",
  "size",
  "stitchCount",
  "progress",
] as const;
export type SortField = (typeof SORT_FIELDS)[number];

export const SORT_DIRS = ["asc", "desc"] as const;
export type SortDir = (typeof SORT_DIRS)[number];

export const UNASSIGNED_FILTER = "__unassigned__" as const;

export type GalleryCardData = OptionalFocalPoint & {
  chartId: string;
  projectId: string | null;
  name: string;
  designerName: string;
  coverImageUrl: string | null;
  coverThumbnailUrl: string | null;
  status: ProjectStatus;
  statusGroup: StatusGroup;
  wantToStartNext: boolean;
  /** Marked, and something is still missing. */
  kitUpFirst: boolean;
  canKitUpFirst: boolean;
  genres: string[];
  /** Null while the total is unknown, or only so far. */
  sizeCategory: SizeCategory | null;
  stitchCount: number;
  stitchCountApproximate: boolean;
  stitchesCompleted: number;
  progressPercent: number;
  fabricStatus: KittingItemStatus;
  threadStatus: KittingItemStatus;
  beadsStatus: KittingItemStatus;
  specialtyStatus: KittingItemStatus;
  threadColourCount: number;
  beadTypeCount: number;
  specialtyItemCount: number;
  /** How many parts are finished, while the project is being stitched or on hold. */
  partsLine: string | null;
  /** How far along she is with the parts that are out, on a SAL with more to come. */
  partsOut: PartsOut | null;
  finishDate: Date | null;
  ffoDate: Date | null;
  hasDigitalCopy: boolean;
  seriesId: string | null;
  seriesName: string | null;
  /** The name she gave the shared projects this one is in. */
  sharedProjectsName: string | null;
  dateAdded: Date;
};
