import type { Fabric as FabricRow, FabricBrand } from "@/generated/prisma/client";

export type { FabricBrand };

/** A project on a piece, with the shared projects it is in, if any. */
export interface LinkedProject {
  id: string;
  chart: { name: string };
  group: { id: string; name: string } | null;
}

/** A piece as its screens read it: its own columns, and every project on it. */
export type Fabric = FabricRow & { linkedProjects: LinkedProject[] };

export type FabricWithBrand = Fabric & { brand: FabricBrand };

export type FabricBrandWithCounts = FabricBrand & { _count: { fabrics: number } };

export type FabricWithProjects = FabricRow & {
  brand: FabricBrand;
  linkedProjects: (LinkedProject & {
    overCount: number;
    chart: { id: string; name: string; stitchesWide: number; stitchesHigh: number };
  })[];
};

export const FABRIC_COUNTS = [14, 16, 18, 20, 22, 25, 28, 30, 32, 36, 40] as const;

export const FABRIC_TYPES = [
  "Aida",
  "Linen",
  "Lugana",
  "Jobelan",
  "Evenweave",
  "Hardanger",
  "Congress Cloth",
  "Other",
] as const;

export const FABRIC_COLOR_FAMILIES = [
  "White",
  "Cream",
  "Blue",
  "Green",
  "Pink",
  "Purple",
  "Red",
  "Yellow",
  "Brown",
  "Gray",
  "Black",
  "Multi",
] as const;

export const FABRIC_COLOR_TYPES = [
  "White",
  "Cream",
  "Natural",
  "Neutrals",
  "Brights",
  "Pastels",
  "Dark",
  "Hand-dyed",
  "Overdyed",
] as const;

export type FabricCount = (typeof FABRIC_COUNTS)[number];
