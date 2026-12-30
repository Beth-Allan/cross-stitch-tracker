import type {
  SupplyBrand,
  Thread,
  Bead,
  SpecialtyItem,
  ProjectThread,
  ProjectBead,
  ProjectSpecialty,
  ColorFamily,
  SupplyType,
  ThreadLine,
  StrandStructure,
} from "@/generated/prisma/client";

export type {
  SupplyBrand,
  Thread,
  Bead,
  SpecialtyItem,
  ProjectThread,
  ProjectBead,
  ProjectSpecialty,
  ColorFamily,
  SupplyType,
  ThreadLine,
  StrandStructure,
};

/**
 * What the skein calculator reads from a thread's line. Any field null is unknown, and an
 * unknown line has no calculated need (THR-011, Q-009).
 */
export type SkeinLine = Pick<ThreadLine, "skeinLengthMm" | "strandStructure" | "cutLengthInches">;

export type ThreadWithBrand = Thread & { brand: SupplyBrand; line: ThreadLine };
export type BeadWithBrand = Bead & { brand: SupplyBrand };
export type SpecialtyItemWithBrand = SpecialtyItem & { brand: SupplyBrand };

export type SupplyTab = "threads" | "beads" | "specialty";

/** One page of one tab of the Supplies catalogue. `totalPages` is 0 when nothing matches. */
export type SupplyCatalogList = {
  page: number;
  totalPages: number;
  /** The ids of the page's supplies that a part of some project uses. */
  usedByParts: string[];
} & (
  | {
      tab: "threads";
      items: ThreadWithBrand[];
      /** The stitches typed for a thread on its parts, by the ids of `usedByParts` */
      stitchesOnParts: Record<string, number>;
    }
  | { tab: "beads"; items: BeadWithBrand[] }
  | { tab: "specialty"; items: SpecialtyItemWithBrand[] }
);

/** How many supplies each tab holds, whatever the search and filters leave showing. */
export type SupplyCatalogCounts = Record<SupplyTab, number>;

/** A thread line as the brand form shows and edits it. */
export type BrandFormLine = Pick<
  ThreadLine,
  "id" | "name" | "skeinLengthMm" | "strandStructure" | "cutLengthInches"
>;

/** A brand with its thread lines, as the supply forms read them. */
export type SupplyBrandWithLines = SupplyBrand & {
  /** Oldest first; empty for a bead or specialty brand. */
  threadLines: BrandFormLine[];
};

export type SupplyBrandWithCounts = SupplyBrandWithLines & {
  _count: { threads: number; beads: number; specialtyItems: number };
};

export type ProjectThreadWithThread = ProjectThread & { thread: ThreadWithBrand };
export type ProjectBeadWithBead = ProjectBead & { bead: BeadWithBrand };
export type ProjectSpecialtyWithItem = ProjectSpecialty & {
  specialtyItem: SpecialtyItemWithBrand;
};

/** Valid strand counts for cross-stitch (1-6 strands of floss). */
export type StrandCount = 1 | 2 | 3 | 4 | 5 | 6;

/** Type guard that validates a number is a valid StrandCount (integer 1-6). */
export function isStrandCount(value: number): value is StrandCount {
  return Number.isInteger(value) && value >= 1 && value <= 6;
}

export const COLOR_FAMILIES: ColorFamily[] = [
  "BLACK",
  "WHITE",
  "RED",
  "ORANGE",
  "YELLOW",
  "GREEN",
  "BLUE",
  "PURPLE",
  "BROWN",
  "GRAY",
  "NEUTRAL",
];

/** Human-readable labels for the colour families, shared by every picker and filter. */
export const COLOR_FAMILY_LABELS: Record<ColorFamily, string> = {
  BLACK: "Black",
  WHITE: "White",
  RED: "Red",
  ORANGE: "Orange",
  YELLOW: "Yellow",
  GREEN: "Green",
  BLUE: "Blue",
  PURPLE: "Purple",
  BROWN: "Brown",
  GRAY: "Gray",
  NEUTRAL: "Neutral",
};

/** What a supply with no colour family is filed under: one with no published colour value. */
export const UNCLASSIFIED_LABEL = "Unclassified";

export const SUPPLY_TYPES: SupplyType[] = ["THREAD", "BEAD", "SPECIALTY"];
