import type { ShoppingFabricNeed, ShoppingSupplyNeed } from "@/types/dashboard";

/** Shared callback type for updating acquired supply quantities in the shopping cart. */
export type OnUpdateAcquired = (
  type: "thread" | "bead" | "specialty",
  junctionId: string,
  quantity: number,
) => void;

/** A supply as the shopping list's views show it. */
export interface ShoppingLine extends ShoppingSupplyNeed {
  /** One line for all the projects that share it: the project id and name are then the shared projects' */
  isShared?: boolean;
}

/** A project's missing fabric, as the shopping list's views show it. */
export interface ShoppingFabricLine extends ShoppingFabricNeed {
  /** The shared projects it is one of */
  sharedIn?: { id: string; name: string };
}

/** What one tick on the shopping list selects: a project, or all of a lot of shared projects. */
export interface ShoppingEntry {
  /** The project's id, or the shared projects' */
  id: string;
  name: string;
  isShared: boolean;
  projects: { id: string; name: string }[];
}
