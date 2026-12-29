import type { StitchSessionRow } from "@/types/session";

/** A saved session as the logging box opens it. */
export interface EditSessionData extends Pick<
  StitchSessionRow,
  "id" | "projectId" | "stitchCount" | "timeSpentMinutes" | "photoKey" | "parts" | "projectParts"
> {
  date: string;
  /** The session's project, for one the picker list does not carry (a finished or unstarted one) */
  projectName?: string;
}

/** The one place a listed session becomes an edit, so no list can leave its split behind. */
export function editSessionOf({ createdAt: _, date, ...session }: StitchSessionRow) {
  return { ...session, date: date.toISOString().split("T")[0] } satisfies EditSessionData;
}
