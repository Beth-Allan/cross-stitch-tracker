import type { Prisma } from "@/generated/prisma/client";
import type { SessionListParams } from "@/lib/validations/session";

/**
 * The order of a list of sessions read a page at a time: the Sessions list and the stats page's
 * session history. Ties are settled down to the id: without that, a tied session can repeat or
 * vanish between pages.
 */
export function sessionOrderBy({
  sort,
  dir,
}: Pick<SessionListParams, "sort" | "dir">): Prisma.StitchSessionOrderByWithRelationInput[] {
  const primary: Record<SessionListParams["sort"], Prisma.StitchSessionOrderByWithRelationInput> = {
    date: { date: dir },
    stitches: { stitchCount: dir },
    // A session with no time sorts as the shortest; Postgres on its own would put it above the longest
    time: { timeSpentMinutes: { sort: dir, nulls: dir === "asc" ? "first" : "last" } },
  };
  return [primary[sort], { date: "desc" }, { createdAt: "desc" }, { id: "desc" }];
}
