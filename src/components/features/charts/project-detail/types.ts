import type { ProjectStatus } from "@/generated/prisma/client";
import type { SizeFigures } from "@/lib/utils/size-category";
import type {
  ProjectThreadWithThread,
  ProjectBeadWithBead,
  ProjectSpecialtyWithItem,
} from "@/types/supply";

export const TAB_VALUES = ["overview", "parts", "supplies", "sessions"] as const;
export type TabValue = (typeof TAB_VALUES)[number];

export const SUPPLY_SORT_OPTIONS = ["added", "alpha"] as const;
export type SupplySortOption = (typeof SUPPLY_SORT_OPTIONS)[number];

export interface ProjectDetailProps {
  chart: {
    id: string;
    name: string;
    isFormalKit: boolean;
    stitchCount: number | null;
    stitchesWide: number | null;
    stitchesHigh: number | null;
    coverImageUrl: string | null;
    coverThumbnailUrl: string | null;
    files: Array<{
      id: string;
      url: string;
      filename: string;
      mimeType: string;
      fileSize: number;
      label: string | null;
      notes: string | null;
      createdAt: Date;
    }>;
    notes: string | null;
    dateAdded: Date;
    designer: { id: string; name: string } | null;
    series: { id: string; name: string; totalCount: number | null } | null;
    genres: { id: string; name: string }[];
    project: {
      id: string;
      userId: string;
      status: ProjectStatus;
      startDate: Date | null;
      finishDate: Date | null;
      ffoDate: Date | null;
      startingStitches: number;
      stitchesCompleted: number;
      strandCount: number;
      overCount: 1 | 2;
      wastePercent: number;
      plannedFabricCount: number | null;
      partsExpected: number | null;
      parts: SizeFigures[];
      storageLocation: { id: string; name: string } | null;
      stitchingApp: { id: string; name: string } | null;
      fabric: { id: string; name: string; count: number; brand: { name: string } } | null;
    } | null;
  };
  supplies: {
    threads: ProjectThreadWithThread[];
    beads: ProjectBeadWithBead[];
    specialty: ProjectSpecialtyWithItem[];
  } | null;
}

export type OverviewSection =
  "kitting" | "progress" | "completion" | "patternDetails" | "dates" | "projectSetup";

export const SECTION_ORDER: Record<ProjectStatus, OverviewSection[]> = {
  UNSTARTED: ["kitting", "patternDetails", "dates", "projectSetup"],
  KITTING: ["kitting", "patternDetails", "dates", "projectSetup"],
  KITTED: ["patternDetails", "projectSetup", "dates"],
  IN_PROGRESS: ["progress", "patternDetails", "dates", "projectSetup"],
  ON_HOLD: ["progress", "patternDetails", "dates", "projectSetup"],
  FINISHED: ["completion", "patternDetails", "dates", "projectSetup"],
  FFO: ["completion", "patternDetails", "dates", "projectSetup"],
};
