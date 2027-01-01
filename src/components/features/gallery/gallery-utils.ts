import type { ProjectStatus } from "@/generated/prisma/client";
import type { SizeCategory } from "@/lib/utils/size-category";
import { calculateSizeCategory, chartTotal, measurableStitches } from "@/lib/utils/size-category";
import { NOT_STARTED_STATUSES } from "@/lib/utils/status";
import { canKitUpFirst } from "@/lib/utils/kitting";
import { partsOut } from "@/lib/utils/parts-out";
import { partsFinishedLine } from "@/lib/utils/parts-tally";
import { calculateProgressPercent } from "@/lib/utils/progress";
import { mapFocalPoint } from "@/types/focal-point";
import type { GalleryChartData } from "@/types/chart";
import type { ProjectSupplies, SupplyRollup } from "@/types/supplies";
import {
  UNASSIGNED_FILTER,
  type GalleryCardData,
  type KittingItemStatus,
  type StatusGroup,
  type SortField,
  type SortDir,
} from "./gallery-types";

export function getStatusGroup(status: ProjectStatus): StatusGroup {
  switch (status) {
    case "IN_PROGRESS":
    case "ON_HOLD":
      return "wip";
    case "UNSTARTED":
    case "KITTING":
    case "KITTED":
      return "unstarted";
    case "FINISHED":
    case "FFO":
      return "finished";
  }
}

function computeSupplyStatus(rollup: SupplyRollup): KittingItemStatus {
  if (rollup.count === 0) return "not-applicable";
  if (rollup.allFulfilled) return "fulfilled";
  if (rollup.anyAcquired) return "partial";
  return "needed";
}

/** A formal kit comes with its fabric and floss, so both are ready whatever is recorded (KIT-008). */
export function computeKittingDots(project: {
  isFormalKit: boolean;
  fabric: { id: string } | null;
  supplies: ProjectSupplies;
}): {
  fabricStatus: KittingItemStatus;
  threadStatus: KittingItemStatus;
  beadsStatus: KittingItemStatus;
  specialtyStatus: KittingItemStatus;
} {
  return {
    fabricStatus: project.isFormalKit || project.fabric ? "fulfilled" : "needed",
    threadStatus: project.isFormalKit ? "fulfilled" : computeSupplyStatus(project.supplies.threads),
    beadsStatus: computeSupplyStatus(project.supplies.beads),
    specialtyStatus: computeSupplyStatus(project.supplies.specialty),
  };
}

/** The star is saved on the project, and says nothing once the chart has been started. */
export function canStartNext(card: Pick<GalleryCardData, "projectId" | "status">): boolean {
  return card.projectId !== null && NOT_STARTED_STATUSES.includes(card.status);
}

export function transformToGalleryCard(
  chart: GalleryChartData,
  imageUrls: Record<string, string>,
): GalleryCardData {
  const status: ProjectStatus = chart.project?.status ?? "UNSTARTED";
  const statusGroup = getStatusGroup(status);

  const total = chartTotal(chart, chart.project);
  const { count: stitchCount, approximate: stitchCountApproximate } = total;
  const measurable = measurableStitches(total);
  const sizeCategory = measurable > 0 ? calculateSizeCategory(measurable) : null;

  const stitchesCompleted = chart.project?.stitchesCompleted ?? 0;
  const progressPercent = calculateProgressPercent(stitchesCompleted, measurable);

  // Kitting dots — default to not-applicable when no project (no supplies linked)
  let fabricStatus: KittingItemStatus = "needed";
  let threadStatus: KittingItemStatus = "not-applicable";
  let beadsStatus: KittingItemStatus = "not-applicable";
  let specialtyStatus: KittingItemStatus = "not-applicable";

  if (chart.project) {
    const dots = computeKittingDots({
      isFormalKit: chart.isFormalKit,
      fabric: chart.project.fabric ? { id: chart.project.fabric.id } : null,
      supplies: chart.project.supplies,
    });
    fabricStatus = dots.fabricStatus;
    threadStatus = dots.threadStatus;
    beadsStatus = dots.beadsStatus;
    specialtyStatus = dots.specialtyStatus;
  }

  const somethingToKit =
    chart.project !== null &&
    canKitUpFirst({
      status,
      isFormalKit: chart.isFormalKit,
      hasFabric: chart.project.fabric !== null,
      supplies: chart.project.supplies,
    });

  return {
    chartId: chart.id,
    projectId: chart.project?.id ?? null,
    name: chart.name,
    designerName: chart.designer?.name ?? "Unknown",
    coverImageUrl: chart.coverImageUrl ? (imageUrls[chart.coverImageUrl] ?? null) : null,
    coverThumbnailUrl: chart.coverThumbnailUrl
      ? (imageUrls[chart.coverThumbnailUrl] ?? null)
      : null,
    ...mapFocalPoint(chart.focalPointX, chart.focalPointY),
    status,
    statusGroup,
    wantToStartNext: chart.project?.wantToStartNext ?? false,
    canKitUpFirst: somethingToKit,
    kitUpFirst: somethingToKit && (chart.project?.kitUpFirst ?? false),
    genres: chart.genres.map((g) => g.name),
    sizeCategory,
    stitchCount,
    stitchCountApproximate,
    stitchesCompleted,
    progressPercent,
    fabricStatus,
    threadStatus,
    beadsStatus,
    specialtyStatus,
    threadColourCount: chart.project?.supplies.threads.count ?? 0,
    beadTypeCount: chart.project?.supplies.beads.count ?? 0,
    specialtyItemCount: chart.project?.supplies.specialty.count ?? 0,
    partsLine: chart.project && partsFinishedLine(chart.project),
    partsOut: partsOut(chart, chart.project),
    finishDate: chart.project?.finishDate ?? null,
    ffoDate: chart.project?.ffoDate ?? null,
    hasDigitalCopy: (chart._count?.files ?? 0) > 0,
    seriesId: chart.series?.id ?? null,
    seriesName: chart.series?.name ?? null,
    sharedProjectsName: chart.project?.group?.name ?? null,
    dateAdded: chart.dateAdded,
  };
}

export const STATUS_GRADIENT_CLASSES: Record<ProjectStatus, string> = {
  UNSTARTED: "bg-gradient-to-br from-stone-200 to-stone-300 dark:from-stone-800 dark:to-stone-700",
  KITTING: "bg-gradient-to-br from-amber-100 to-amber-200 dark:from-amber-900 dark:to-amber-800",
  KITTED:
    "bg-gradient-to-br from-emerald-100 to-emerald-200 dark:from-emerald-900 dark:to-emerald-800",
  IN_PROGRESS: "bg-gradient-to-br from-sky-100 to-sky-200 dark:from-sky-900 dark:to-sky-800",
  ON_HOLD:
    "bg-gradient-to-br from-orange-100 to-orange-200 dark:from-orange-900 dark:to-orange-800",
  FINISHED:
    "bg-gradient-to-br from-violet-100 to-violet-200 dark:from-violet-900 dark:to-violet-800",
  FFO: "bg-gradient-to-br from-rose-100 to-rose-200 dark:from-rose-900 dark:to-rose-800",
};

export function getCelebrationClasses(status: ProjectStatus): string | null {
  if (status === "FINISHED") {
    return "border-2 border-violet-500 shadow-[0_0_0_1px_rgb(139_92_246/0.15),0_0_12px_rgb(139_92_246/0.08)] dark:shadow-[0_0_0_1px_rgb(139_92_246/0.25),0_0_12px_rgb(139_92_246/0.2)]";
  }
  if (status === "FFO") {
    return "border-2 border-rose-500 shadow-[0_0_0_1px_rgb(244_63_94/0.15),0_0_12px_rgb(244_63_94/0.08)] dark:shadow-[0_0_0_1px_rgb(244_63_94/0.25),0_0_12px_rgb(244_63_94/0.2)]";
  }
  return null;
}

export const STATUS_SORT_ORDER: Record<ProjectStatus, number> = {
  UNSTARTED: 0,
  KITTING: 1,
  KITTED: 2,
  IN_PROGRESS: 3,
  ON_HOLD: 4,
  FINISHED: 5,
  FFO: 6,
};

export const SIZE_SORT_ORDER: Record<SizeCategory, number> = {
  Mini: 0,
  Small: 1,
  Medium: 2,
  Large: 3,
  BAP: 4,
};

/** A card with no size sorts below the smallest. */
function sizeRank(size: SizeCategory | null): number {
  return size === null ? -1 : SIZE_SORT_ORDER[size];
}

export function compareFn(
  field: SortField,
  dir: SortDir,
): (a: GalleryCardData, b: GalleryCardData) => number {
  const multiplier = dir === "desc" ? -1 : 1;

  return (a: GalleryCardData, b: GalleryCardData): number => {
    let result: number;

    switch (field) {
      case "name":
        result = a.name.localeCompare(b.name);
        break;
      case "designer": {
        // "Unknown" sorts last in ascending
        const aIsUnknown = a.designerName === "Unknown" || a.designerName === "";
        const bIsUnknown = b.designerName === "Unknown" || b.designerName === "";
        if (aIsUnknown && !bIsUnknown) result = 1;
        else if (!aIsUnknown && bIsUnknown) result = -1;
        else result = a.designerName.localeCompare(b.designerName);
        break;
      }
      case "status":
        result = STATUS_SORT_ORDER[a.status] - STATUS_SORT_ORDER[b.status];
        break;
      case "size":
        result = sizeRank(a.sizeCategory) - sizeRank(b.sizeCategory);
        break;
      case "stitchCount":
        result = a.stitchCount - b.stitchCount;
        break;
      case "progress":
        result = a.progressPercent - b.progressPercent;
        break;
      case "dateAdded":
        result = a.dateAdded.getTime() - b.dateAdded.getTime();
        break;
      default: {
        const _exhaustive: never = field;
        result = _exhaustive;
      }
    }

    return result * multiplier;
  };
}

export function filterAndSort(
  cards: GalleryCardData[],
  options: {
    search: string;
    statusFilter: string[];
    sizeFilter: string[];
    seriesFilter: string[];
    sort: SortField;
    dir: SortDir;
  },
): GalleryCardData[] {
  let result = cards;

  // Search filter (case-insensitive name + designer match)
  if (options.search) {
    const q = options.search.toLowerCase();
    result = result.filter(
      (c) => c.name.toLowerCase().includes(q) || c.designerName.toLowerCase().includes(q),
    );
  }

  // Status filter
  if (options.statusFilter.length > 0) {
    result = result.filter((c) => options.statusFilter.includes(c.status));
  }

  // Size filter
  if (options.sizeFilter.length > 0) {
    result = result.filter(
      (c) => c.sizeCategory !== null && options.sizeFilter.includes(c.sizeCategory),
    );
  }

  // Series filter
  if (options.seriesFilter.length > 0) {
    const seriesFilter = options.seriesFilter;
    const hasUnassigned = seriesFilter.includes(UNASSIGNED_FILTER);
    const namedIds = seriesFilter.filter((v) => v !== UNASSIGNED_FILTER);
    result = result.filter(
      (c) =>
        (hasUnassigned && c.seriesId === null) ||
        (namedIds.length > 0 && c.seriesId !== null && namedIds.includes(c.seriesId)),
    );
  }

  // Sort
  return [...result].sort(compareFn(options.sort, options.dir));
}
