/** Why a formal kit is left out of shared projects, and why a shared project's chart cannot be one. */
export const KIT_CANNOT_SHARE = "A kit comes with its own supplies, so it can't share";

/** Why a project cannot join shared projects, in the words its row shows, or null when it can. */
export function whyCannotShare(project: {
  isFormalKit: boolean;
  /** The shared projects it is in already */
  sharedIn: string | null;
}): string | null {
  if (project.isFormalKit) return KIT_CANNOT_SHARE;
  if (project.sharedIn !== null) return `Already shared, in ${project.sharedIn}`;
  return null;
}

export function sharedProjectsPath(sharedProjectsId: string): string {
  return `/charts/shared/${sharedProjectsId}`;
}

/** "1 project", "3 projects" */
export function projectCount(count: number): string {
  return `${count} ${count === 1 ? "project" : "projects"}`;
}
