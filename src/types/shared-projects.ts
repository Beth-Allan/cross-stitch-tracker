import type { ProjectStatus } from "@/generated/prisma/client";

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
}

/** Projects that share one lot of supplies, in the order they joined. */
export interface SharedProjects {
  id: string;
  name: string;
  projects: SharedProject[];
}
