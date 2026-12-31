import type { ProjectStatus } from "@/generated/prisma/client";
import type { SizeFigures } from "@/lib/utils/size-category";
import type { PartData } from "@/types/chart";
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
      parts: (SizeFigures &
        Pick<PartData, "name" | "finishedAt" | "colourIds" | "colourStitches" | "untracked">)[];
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

const SECTION_ORDER: Record<ProjectStatus, OverviewSection[]> = {
  UNSTARTED: ["kitting", "patternDetails", "dates", "projectSetup"],
  KITTING: ["kitting", "patternDetails", "dates", "projectSetup"],
  KITTED: ["patternDetails", "projectSetup", "dates"],
  IN_PROGRESS: ["progress", "patternDetails", "dates", "projectSetup"],
  ON_HOLD: ["progress", "patternDetails", "dates", "projectSetup"],
  FINISHED: ["completion", "patternDetails", "dates", "projectSetup"],
  FFO: ["completion", "patternDetails", "dates", "projectSetup"],
};

/**
 * The page's cards in order. A project not yet marked as being stitched has no progress card, unless
 * stitches are done on it: a number she typed or logged is never hidden.
 */
export function overviewSections(
  status: ProjectStatus,
  stitchesCompleted: number,
): OverviewSection[] {
  const sections = SECTION_ORDER[status];
  const showsStitches = sections.includes("progress") || sections.includes("completion");
  return stitchesCompleted > 0 && !showsStitches ? ["progress", ...sections] : sections;
}
