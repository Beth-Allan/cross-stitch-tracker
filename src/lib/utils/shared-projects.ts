/** Why a formal kit is left out of shared projects, and why a shared project's chart cannot be one. */
export const KIT_CANNOT_SHARE = "A kit comes with its own supplies, so it can't share";

/** Why the last project in is not taken out: a page read before the others left still offers it. */
export const ONLY_ONE_LEFT =
  "No other project shares with this one any more. Reload the page, then stop sharing.";

/** Said when a box that asks first could not read what would change. */
export const FIGURES_FAILED = "Couldn't work out what changes. Please try again.";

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

/** The names as the drawings join them: "Sugar Skull, Marigolds and Guitar". */
export const nameList = (names: string[]) => new Intl.ListFormat("en-GB").format(names);

/** The shared projects that every one of these is in, or null when they are not all in the same ones. */
export function sharedByAll<Shared extends { id: string }>(
  projects: { group: Shared | null }[],
): Shared | null {
  const shared = projects[0]?.group ?? null;
  return projects.every(({ group }) => group?.id === shared?.id) ? shared : null;
}
