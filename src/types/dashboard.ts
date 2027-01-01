import type { ProjectStatus } from "@/generated/prisma/client";
import type { OptionalFocalPoint } from "@/types/focal-point";
import type { PartsOut } from "@/lib/utils/parts-out";
import type { StitchTotal } from "@/lib/utils/size-category";
import type { SharedProject } from "@/types/shared-projects";

// ─── Currently Stitching ───────────────────────────────────────────────────

export type CurrentlyStitchingProject = OptionalFocalPoint & {
  projectId: string;
  chartId: string;
  projectName: string;
  designerName: string | null;
  coverThumbnailUrl: string | null;
  status: ProjectStatus;
  stitchesCompleted: number;
  totalStitches: number;
  progressPercent: number; // 0-100, capped
  lastSessionDate: Date | null;
  totalTimeMinutes: number;
  stitchingDays: number;
  partsLine: string | null; // partsFinishedLine(project)
  partsOut: PartsOut | null;
};

// ─── Start Next ────────────────────────────────────────────────────────────

export type StartNextProject = OptionalFocalPoint & {
  projectId: string;
  chartId: string;
  projectName: string;
  designerName: string | null;
  coverThumbnailUrl: string | null;
  coverImageUrl: string | null;
  status: ProjectStatus;
  totalStitches: number;
  genres: string[];
};

// ─── Buried Treasures ──────────────────────────────────────────────────────

export type BuriedTreasure = OptionalFocalPoint & {
  chartId: string;
  projectId: string | null;
  chartName: string;
  designerName: string | null;
  coverThumbnailUrl: string | null;
  dateAdded: Date;
  daysInLibrary: number;
  genres: string[];
};

// ─── Spotlight ─────────────────────────────────────────────────────────────

export type SpotlightProject = OptionalFocalPoint & {
  projectId: string;
  chartId: string;
  projectName: string;
  designerName: string | null;
  coverThumbnailUrl: string | null;
  coverImageUrl: string | null;
  status: ProjectStatus;
  genres: string[];
  totalStitches: number;
  progressPercent: number;
  partsLine: string | null; // partsFinishedLine(project)
  partsOut: PartsOut | null;
};

// ─── Collection Stats ──────────────────────────────────────────────────────

export interface CollectionStats {
  totalProjects: number;
  totalWIP: number;
  totalOnHold: number;
  totalUnstarted: number;
  totalFinished: number;
  totalStitchesCompleted: number;
  mostRecentFinish: { projectId: string; name: string; finishDate: Date } | null;
  largestProject: { projectId: string; name: string; stitchCount: number } | null;
}

// ─── Main Dashboard Composite ──────────────────────────────────────────────

export interface MainDashboardData {
  currentlyStitching: CurrentlyStitchingProject[];
  startNextProjects: StartNextProject[];
  buriedTreasures: BuriedTreasure[];
  collectionStats: CollectionStats;
  spotlightProject: SpotlightProject | null;
  /** Today's calendar date (YYYY-MM-DD) in the user's timezone, for "days since" figures */
  today: string;
}

// ─── Hero Stats (Project Dashboard) ────────────────────────────────────────

export interface HeroStatsData {
  totalWIPs: number;
  averageProgress: number;
  closestToCompletion: { projectId: string; name: string; percent: number } | null;
  finishedThisYear: number;
  finishedAllTime: number;
  totalStitchesAllProjects: number;
}

// ─── Progress Buckets ──────────────────────────────────────────────────────

export type ProgressBucketId = "unstarted" | "0-25" | "25-50" | "50-75" | "75-100";

export type BucketProject = OptionalFocalPoint & {
  projectId: string;
  chartId: string;
  projectName: string;
  designerName: string | null;
  coverThumbnailUrl: string | null;
  status: ProjectStatus;
  progressPercent: number;
  totalStitches: number;
  stitchesCompleted: number;
  lastSessionDate: Date | null;
  stitchingDays: number;
  partsLine: string | null; // partsFinishedLine(project)
  partsOut: PartsOut | null;
};

export interface ProgressBucket {
  id: ProgressBucketId;
  label: string;
  range: string;
  count: number;
  projects: BucketProject[];
}

// ─── Finished Projects ─────────────────────────────────────────────────────

export interface FinishedProjectData {
  projectId: string;
  chartId: string;
  projectName: string;
  designerName: string | null;
  coverThumbnailUrl: string | null;
  fabricDescription: string | null;
  startDate: Date | null;
  finishDate: Date | null;
  startToFinishDays: number | null;
  stitchingDays: number;
  totalStitches: number;
  threadCount: number;
  beadCount: number;
  specialtyCount: number;
  avgDailyStitches: number;
  genres: string[];
}

// ─── Project Dashboard Composite ───────────────────────────────────────────

export interface ProjectDashboardData {
  heroStats: HeroStatsData;
  progressBuckets: ProgressBucket[];
  finishedProjects: FinishedProjectData[];
}

// ─── Shopping Cart Types ───────────────────────────────────────────────────

export type ShoppingCartProject = OptionalFocalPoint & {
  total: StitchTotal;
  projectId: string;
  chartId: string;
  projectName: string;
  designerName: string | null;
  coverThumbnailUrl: string | null;
  status: ProjectStatus;
  threadCount: number;
  beadCount: number;
  specialtyCount: number;
  /** There is fabric to buy and its size is known, so it is a line on the list. */
  fabricNeeded: boolean;
  /** Fabric is assigned, or the chart is a formal kit, which comes with it. */
  hasFabric: boolean;
  /** Marked, and something is still missing. */
  kitUpFirst: boolean;
  canKitUpFirst: boolean;
};

export interface ShoppingSupplyNeed {
  junctionId: string;
  supplyId: string;
  brandName: string;
  /** The line's name when the brand has several; null for a one-line brand and specialty items. */
  lineName: string | null;
  code: string;
  colorName: string;
  hexColor: string | null;
  /**
   * A thread's or bead's discontinued mark and its substitute note; absent on specialty items. A
   * warning only: a marked thread or bead still counts in every need and stays on the list.
   */
  discontinued?: boolean;
  substituteNote?: string | null;
  /**
   * `null` only on a thread line with no known skein length, strand structure or cut, so no need
   * can be worked out (THR-011). Such a line is still to buy and never in hand, and shows as
   * "Unknown" — never 0.
   */
  quantityRequired: number | null;
  quantityAcquired: number;
  /**
   * Why the need may still grow, in words for the screen, on a thread whose parts are not all
   * counted. Such a line is still to buy whatever is in hand. Absent on beads and specialty items.
   */
  soFar?: string | null;
  unit: string;
  projectId: string;
  projectName: string;
}

export interface ShoppingFabricNeed {
  projectId: string;
  projectName: string;
  stitchesWide: number;
  stitchesHigh: number;
  hasFabric: boolean;
  fabricName: string | null;
}

export interface ShoppingCartData {
  projects: ShoppingCartProject[];
  threads: ShoppingSupplyNeed[];
  beads: ShoppingSupplyNeed[];
  specialty: ShoppingSupplyNeed[];
  fabrics: ShoppingFabricNeed[];
}

/** One supply for all the projects that share it. `brandName` has its line's name in it already. */
export type SharedShoppingNeed = Omit<
  ShoppingSupplyNeed,
  "junctionId" | "projectId" | "projectName"
>;

/** Projects that share supplies, as one entry on the shopping list. */
export interface SharedShoppingEntry {
  sharedProjectsId: string;
  name: string;
  /** Every project in it, finished or not, in the order they joined */
  projects: (Pick<SharedProject, "id" | "chartId" | "name" | "status" | "coverKey"> &
    Pick<ShoppingCartProject, "hasFabric" | "canKitUpFirst" | "kitUpFirst">)[];
  threads: SharedShoppingNeed[];
  beads: SharedShoppingNeed[];
  specialty: SharedShoppingNeed[];
  /** One for each unfinished project with no piece, once its chart's size is known */
  fabrics: ShoppingFabricNeed[];
}

export interface ShoppingList {
  unshared: ShoppingCartData;
  shared: SharedShoppingEntry[];
}
