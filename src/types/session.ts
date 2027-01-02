import type { ProjectStatus } from "@/generated/prisma/client";
import type { SessionListParams } from "@/lib/validations/session";
import type { SharedPiece } from "@/types/shared-projects";

// ─── Parts in the Logging Box ───────────────────────────────────────────────

/** One of a project's parts, in the order the logging box lists them (`partsForLogging`). */
export interface LoggingPart {
  id: string;
  name: string;
  finished: boolean;
  /** What its sessions have given it so far */
  stitched: number;
  /** What it counts beyond them now that it is finished (`partTopUps`), 0 when nothing */
  untracked: number;
  /** The day it counts as finished, null while it is not (`finishDay`) */
  finishDay: string | null;
  size: number; // partSize(part).count, 0 when it has none
  /** Its own count, null when it has none, whatever `size` says: what `topUpSize` reads */
  stitchCount: number | null;
}

/** The stitches of one session given to one part. What no part was given is the project's alone. */
export interface SessionPartStitches {
  partId: string;
  stitches: number;
}

// ─── Session Row (for table display) ────────────────────────────────────────

export interface StitchSessionRow {
  id: string;
  projectId: string;
  projectName: string; // From chart.name via project relation
  date: Date;
  stitchCount: number;
  timeSpentMinutes: number | null;
  photoKey: string | null;
  createdAt: Date;
  parts: SessionPartStitches[];
  /** The project's parts, where the rows are of many projects and the picker may lack this one */
  projectParts?: LoggingPart[];
}

// ─── One Page of the Session Log ────────────────────────────────────────────

export interface SessionSort {
  field: SessionListParams["sort"];
  dir: SessionListParams["dir"];
}

export interface SessionListPage {
  sessions: StitchSessionRow[]; // This page's only
  total: number; // Every session logged, across all pages
  page: number; // The page shown, which is the last one when the address asks past the end
  totalPages: number; // 0 when nothing is logged
}

// ─── Active Project for Picker ──────────────────────────────────────────────

export interface ActiveProjectForPicker {
  projectId: string;
  chartId: string;
  chartName: string;
  coverThumbnailUrl: string | null;
  status: ProjectStatus;
  stitchesCompleted: number;
  totalStitches: number; // chartTotalStitches(chart, project)
  parts: LoggingPart[];
}

// ─── Project Session Stats (mini-stat cards) ────────────────────────────────

export interface ProjectSessionStats {
  totalStitches: number; // Sum of all session stitchCounts
  sessionsLogged: number; // Count of sessions
  avgPerSession: number; // totalStitches / sessionsLogged (0 if no sessions)
  activeSince: Date | null; // Earliest session date (null if no sessions)
}

// ─── Pattern Dive Types ─────────────────────────────────────────────────────

export interface WhatsNextProject {
  chartId: string;
  chartName: string;
  coverThumbnailUrl: string | null;
  designerName: string | null;
  status: ProjectStatus;
  wantToStartNext: boolean;
  /** Marked, and something is still missing. */
  kitUpFirst: boolean;
  canKitUpFirst: boolean;
  /** Ready to start or starred, or waiting to be kitted. A chart is on one list only. */
  list: "start" | "kit";
  kittingPercent: number; // 0-100
  dateAdded: Date;
  totalStitches: number;
  partsLine: string | null; // partsInLine(project)
}

export interface FabricRequirementRow {
  chartId: string;
  projectId: string;
  chartName: string;
  isFormalKit: boolean; // Comes with its fabric (KIT-008), so it never needs one
  coverThumbnailUrl: string | null;
  designerName: string | null;
  stitchesWide: number;
  stitchesHigh: number;
  totalStitches: number;
  fabricCount: number | null; // From linked fabric, null if no fabric
  overCount: 1 | 2; // The project's own setting; divides fabricCount to give the effective count
  fabricName: string | null;
  fabricId: string | null;
  requiredWidth: number | null; // Exact inches from fabric-calculator; null when no fabric assigned
  requiredHeight: number | null;
  assignedFabric: {
    id: string;
    name: string;
    brandName: string;
    count: number;
    shortestEdgeInches: number;
    longestEdgeInches: number;
  } | null;
  matchingFabrics: FabricRequirementCandidate[]; // Fit at the project's own over-count
  overOneOnlyFabrics: FabricRequirementCandidate[]; // FAB-007: shown with the qualifier, never counted as fitting
  unmeasuredCandidateCount: number; // Stash pieces with no size recorded, so not judged either way
  sharedPieces: SharedPiece[]; // Those the projects it shares with are on, its own left out; never judged for fit
  isOnSharedPiece: boolean; // Another project is on its fabric too, so it gets no verdict on fit
}

export interface FabricRequirementCandidate {
  id: string;
  name: string;
  brandName: string;
  count: number;
  shortestEdgeInches: number;
  longestEdgeInches: number;
}

export interface StorageGroup {
  locationId: string | null; // null for "No Location" group
  locationName: string;
  items: StorageGroupItem[];
}

export interface StorageGroupItem {
  type: "project" | "fabric";
  id: string; // chartId for projects, fabricId for fabrics
  name: string;
  coverThumbnailUrl: string | null;
  status?: ProjectStatus; // Only for projects
  fabricCount?: number; // Only for fabrics
  brandName?: string; // Only for fabrics
}
