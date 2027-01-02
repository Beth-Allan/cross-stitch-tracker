import type { ProjectStatus } from "@/generated/prisma/client";
import type { DesignToSize } from "@/lib/utils/stitched-size";

/** A project in the box that picks which ones share. */
export interface ProjectToShare {
  id: string;
  name: string;
  status: ProjectStatus;
  coverUrl: string | null;
  /** Why it cannot join, in place of its status, or null when it can */
  whyNot: string | null;
}

/** Shared projects a new chart can join. */
export interface SharedProjectsToJoin {
  id: string;
  name: string;
  /** The project in it while there is one ("Sugar Skull"), then how many ("4 projects") */
  holds: string;
  /** The pieces of fabric its projects are on, which the chart can go on too */
  pieces: SharedPiece[];
}

/** A piece of fabric as the shared projects' page reads it. */
export interface SharedPiece {
  id: string;
  name: string;
  brand: string;
  count: number;
  type: string;
  /** 0 when not recorded, as is the longest edge */
  shortestEdgeInches: number;
  longestEdgeInches: number;
  /** Every project on it, one that no longer shares included */
  projects: (DesignToSize & { id: string; name: string })[];
}

export interface SharedProject {
  id: string;
  chartId: string;
  name: string;
  status: ProjectStatus;
  /** Its own progress against its whole design */
  percent: number;
  /** The storage key of the picture a list shows */
  coverKey: string | null;
  /** The piece it is on, if any */
  fabric: SharedPiece | null;
}

/** Projects that share one lot of supplies, in the order they joined. */
export interface SharedProjects {
  id: string;
  name: string;
  projects: SharedProject[];
}

/** A supply on the list of a project that shares. */
export interface SharedLine {
  id: string;
  kind: "thread" | "bead" | "specialty";
  supplyId: string;
  /** Its brand and code, "DMC 740" */
  label: string;
  /** Its brand, with the line's name where the brand has several */
  brand: string;
  /** The colour's own name */
  name: string;
  code: string;
  hexColor: string | null;
  /** As on a supply row: absent on a specialty item */
  discontinued?: boolean;
  substituteNote?: string | null;
  inHand: number;
  /** Unticked: the project does not use it */
  notInUse: boolean;
  /** Whether its need is one she typed on the project */
  hasTypedNeed: boolean;
  /** Whether stitches are typed for it, on the project or on its parts */
  hasStitches: boolean;
  /** Whether any of the project's parts is ticked for it */
  isOnParts: boolean;
}

/** A project that shares, with every supply on its list, ticked or not. */
export interface ProjectWithLines {
  id: string;
  name: string;
  hasFabric: boolean;
  lines: SharedLine[];
}

/** One supply, and how many she has of it on each side once a project is taken out. */
export interface SplitRow extends Pick<SharedLine, "id" | "label" | "name" | "hexColor"> {
  goes: number;
  stays: number;
}

/** What taking one project out of shared projects does. */
export interface TakingOut {
  /** The projects that go on sharing, by name */
  others: string[];
  hasFabric: boolean;
  /** How many supplies are ticked for the project */
  ticked: number;
  /** Beads or specialty items are among them, so "thread" and "colours" do not cover them all */
  isMixed: boolean;
  rows: SplitRow[];
}

/** What stopping sharing does. */
export interface StoppingSharing {
  projects: string[];
  hasFabric: boolean;
  /** As on `TakingOut` */
  isMixed: boolean;
  /** What she has of supplies no project is ticked for, which nothing will record */
  unrecorded: (Pick<SharedLine, "id" | "label" | "name" | "inHand"> & { unit: "skein" | "pack" })[];
}

/** What shared projects need and have of one supply, all of them together. */
export interface SharedFigures {
  /** Added up from the ticked lines: null when one of them is unknown, 0 when none is ticked */
  workedOut: number | null;
  /** The need she typed for the shared projects, kept even while no project is ticked */
  typed: number | null;
  /** The need that counts: null when unknown, and 0 when no project is ticked */
  need: number | null;
  /** The worked-out need has risen since she typed hers, so both are shown until she keeps one */
  mustChoose: boolean;
  /** Every project's own have, ticked or not */
  have: number;
  /** Why the need may still grow, for each line it is so of; empty when it is final */
  soFar: { projectId: string; reason: string }[];
}

/** A supply on the shared list, with its figures. */
export interface SharedSupply extends SharedFigures {
  kind: SharedLine["kind"];
  supplyId: string;
  /** While she must choose, the projects using it that joined after she typed her need */
  joinedSince: string[];
}

/** A supply as the shared projects' page lists it, with every project given by name. */
export interface SharedSupplyRow
  extends
    Omit<SharedSupply, "soFar">,
    Pick<SharedLine, "brand" | "code" | "name" | "hexColor" | "discontinued" | "substituteNote"> {
  /** The projects ticked for it, in words: "All 3", or their names */
  usedBy: string;
  /** Whether any project is ticked for it */
  isUsed: boolean;
  soFar: string[];
  /** What goes with it when it is taken off the list */
  removing: {
    /** The projects ticked for it, by name */
    from: string[];
    /** A need she typed, for them all or on one project */
    need: boolean;
    stitches: boolean;
    parts: boolean;
  };
}
