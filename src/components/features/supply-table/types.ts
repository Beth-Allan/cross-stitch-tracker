/**
 * Type contracts for the Unified Supply Table component system.
 *
 * This file defines the adapter interface, data types, and component props
 * used across both supply table implementations (the server-action and
 * creation-flow adapters).
 */

import type { SharedLine, SharedSupplyRow } from "@/types/shared-projects";
import type { ColorFamily, SkeinLine, StrandCount, SupplyBrandWithLines } from "@/types/supply";

export type SupplyType = "THREAD" | "BEAD" | "SPECIALTY";

/** A column heading, in this table and the shared projects' one. */
export const HEADER_CLASS =
  "text-left px-3 py-2 text-[11px] font-semibold text-muted-foreground uppercase tracking-[0.04em] border-b-2 border-border whitespace-nowrap bg-card";

export const UNIT_LABELS: Record<SupplyType, string> = {
  THREAD: "sk",
  BEAD: "pkg",
  SPECIALTY: "item",
};

/** The settings a project's thread needs are worked out from. */
export interface CalcParams {
  fabricCount: number;
  strandCount: StrandCount;
  overCount: 1 | 2;
  wastePercent: number;
}

export interface FabricOption {
  value: string;
  label: string;
  count: number;
  /** On a piece other projects are on: its size and who they are */
  sharedNote?: string;
}

/**
 * What the app assumes when a project's own settings are not known: 14 count, 2 strands, over
 * one (THR-018); whether 20% waste is right is open question Q-006. The one home of these values
 * in the app. The database keeps its own defaults for the last three, held equal by a test.
 */
export const DEFAULT_CALC_PARAMS: CalcParams = {
  fabricCount: 14,
  strandCount: 2,
  overCount: 1,
  wastePercent: 20,
};

/**
 * Normalized supply row for table display (type-erased across Thread/Bead/Specialty).
 * Maps from the three junction tables into a single renderable format.
 */
export interface SupplyRow {
  id: string; // junction table ID
  supplyId: string; // supply catalog ID
  type: SupplyType;
  code: string; // colorCode or productCode
  name: string; // colorName
  brandName: string;
  /**
   * The line's name when the brand has several (Kreinik's "Very Fine #4 Braid"), shown after the
   * brand; null for a one-line brand, whose line has no name. Not `line`, the calculator's view.
   */
  lineName: string | null;
  /** Null when the maker publishes no colour value: the swatch shows its empty state. */
  hexColor: string | null;
  /** Only meaningful for threads: her own count, or the parts' sum when she has typed none */
  stitchCount: number;
  /** What the project's parts say of a thread; absent where nothing has parts, as on a new chart */
  partsSum?: number;
  /** Whether `stitchCount` is that sum */
  isPartsSum?: boolean;
  /** Why the need may still grow, in words for the screen; null or absent when it is final */
  soFar?: string | null;
  /**
   * quantityRequired. Null only for a thread whose line has no known length, strand structure
   * or cut: the need is unknown, never a figure from a default (THR-011, Q-009).
   */
  need: number | null;
  have: number; // quantityAcquired
  isNeedOverridden: boolean; // only meaningful for threads
  /** The thread's line, which the skein calculator reads; null for beads and specialty. */
  line: SkeinLine | null;
  /**
   * A thread's or bead's discontinued mark and its substitute note, shown with the colour's name.
   * Absent on a specialty item; a thread or bead row restored from a draft saved before rows
   * carried it reads `false`. Either way, unmarked.
   */
  discontinued?: boolean;
  substituteNote?: string | null;
  /**
   * The figures of all the projects that share it, shown in place of `need`, `have` and `soFar`,
   * which stay the project's own. Absent where the project shares with nothing.
   */
  shared?: SharedSupplyRow;
}

/** What a row shows, and what the totals count. */
export function shownFigures({ need, have, soFar, shared }: SupplyRow): {
  need: number | null;
  have: number;
  /** Why the need may still grow; empty when it is final */
  soFar: string[];
} {
  return shared ?? { need, have, soFar: soFar ? [soFar] : [] };
}

/**
 * Search result from the autocomplete dropdown.
 * Represents a supply from the catalog (not yet linked to a project).
 */
export interface SupplySearchResult {
  id: string;
  type: SupplyType;
  code: string;
  name: string;
  brandName: string;
  /**
   * The line's name when the brand has several (Kreinik's "Very Fine #4 Braid"), shown after the
   * brand, or alone under the search list's brand heading; null for a one-line brand, whose line has
   * no name. Not `line`, the calculator's view.
   */
  lineName: string | null;
  brandId: string;
  /** Null when the maker publishes no colour value: the swatch shows its empty state. */
  hexColor: string | null;
  /** The thread's line, which the skein calculator reads; null for beads and specialty. */
  line: SkeinLine | null;
  /** A thread's or bead's discontinued mark and its substitute note; absent on a specialty item. */
  discontinued?: boolean;
  substituteNote?: string | null;
}

/**
 * Data required to create a new supply that doesn't exist in the catalog.
 * Used by the InlineCreateDialog.
 */
export interface CreateSupplyData {
  name: string;
  code?: string;
  /** The brand chosen, or `"default"` for its type's "Custom" brand, which the server makes. */
  brandId: string;
  /**
   * The chosen brand's name, which the chart form's new row shows until the chart is saved
   * ("Custom (Thread)" for `"default"`).
   */
  brandName: string;
  /**
   * The line a thread is filed on, sent only when its brand has several; left out, a one-line
   * brand's thread takes that line.
   */
  lineId?: string;
  hexColor?: string;
  /**
   * Chosen in the create dialog for threads and beads — quick-add must ask rather than
   * file silently under Neutral (Beth's ruling, 2026-08-17). Absent for specialty items,
   * which carry no colour family.
   */
  colorFamily?: ColorFamily;
}

/**
 * `have` is the figure a have was saved as, where that can be less than the one sent, and `need` the
 * need that counts once hers is saved, where that can be more.
 */
export type Result =
  { success: true; id?: string; have?: number; need?: number } | { success: false; error: string };

/**
 * Adapter interface abstracting data operations for the supply table.
 *
 * ServerActionAdapter (wired to supply-actions.ts)
 * CreationFlowAdapter (buffers until two-phase save)
 */
export interface SupplyTableAdapter {
  /**
   * True when the rows are a saved project's, whose fabric, count and settings rework its needs on
   * the server as they save: the table then sends no per-line saves of its own when they change.
   */
  readonly reworksNeedsOnServer: boolean;
  /** `isNeedOverridden` says `need` was typed rather than worked out, so a rework leaves it. */
  addThread(
    threadId: string,
    stitchCount: number,
    need: number | null,
    isNeedOverridden?: boolean,
  ): Promise<Result>;
  addBead(beadId: string, need: number): Promise<Result>;
  addSpecialty(itemId: string, need: number): Promise<Result>;
  updateQuantity(
    type: SupplyType,
    junctionId: string,
    field: "stitchCount" | "need" | "have",
    value: number,
  ): Promise<Result>;
  /** Hands a thread's need back to the calculator: saves `need` and clears the typed mark. */
  backToCalculated(junctionId: string, need: number): Promise<Result>;
  /** Drops a need she typed for all the projects that share a row. Absent where none can. */
  backToWorkedOut?(junctionId: string): Promise<Result>;
  /** Ticks or unticks supplies on the shared list for the project, in one write. Absent where none is. */
  choose?(supplies: Pick<SharedLine, "kind" | "supplyId">[], isUsed: boolean): Promise<Result>;
  remove(type: SupplyType, junctionId: string): Promise<Result>;
  /** Loads what `searchSupplies` searches, ahead of the typing; again when it may be out of date. */
  prepareSearch(): void;
  searchSupplies(type: SupplyType, query: string): Promise<SupplySearchResult[]>;
  createSupply(type: SupplyType, data: CreateSupplyData): Promise<SupplySearchResult>;
  /** The thread brands, with their lines, that quick-add can file a new colour under. */
  loadThreadBrands(): Promise<SupplyBrandWithLines[]>;
}

/** A part that uses a supply, with the stitches she typed for it there: 0 where she typed none. */
export interface PartUsing {
  name: string;
  stitches: number;
}

export interface SupplyTableProps {
  threads: SupplyRow[];
  beads: SupplyRow[];
  specialty: SupplyRow[];
  adapter: SupplyTableAdapter;
  calcParams?: Partial<CalcParams>;
  /**
   * Set where projects share the rows, which then carry the shared figures: Need and Have are marked
   * as shared, and a tick for whether this project uses a supply takes the remove button's place.
   */
  sharing?: {
    projectName: string;
    /** On the shared list, and not ticked for this project */
    notInUse: SharedSupplyRow[];
  };
  existingSupplyIds?: Set<string>;
  /**
   * The parts that use a row, by its id. Removing a row that has any asks first, names them and says
   * what goes with it. Left out where there are no parts, as on a new chart: every row then goes at once.
   */
  partsUsing?: (rowId: string) => PartUsing[];
}
