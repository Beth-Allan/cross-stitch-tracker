import {
  beadSearchResult,
  specialtySearchResult,
  threadSearchResult,
} from "@/components/features/supply-table/search-results";
import { getBeads, getSpecialtyItems, getThreads } from "@/lib/actions/supply-actions";
import { requireAuth } from "@/lib/auth-guard";

/**
 * Every supply, as the supply search lists it: the browser loads this once and searches it itself.
 *
 * A route rather than a server action because Next.js sends a page's actions one at a time, so an
 * action would wait behind the save, and the page refresh, of a colour just added.
 */
export async function GET(): Promise<Response> {
  try {
    await requireAuth();
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [threads, beads, specialtyItems] = await Promise.all([
    getThreads(),
    getBeads(),
    getSpecialtyItems(),
  ]);

  return Response.json([
    ...threads.map(threadSearchResult),
    ...beads.map(beadSearchResult),
    ...specialtyItems.map(specialtySearchResult),
  ]);
}
