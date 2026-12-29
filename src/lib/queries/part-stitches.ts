import { prisma } from "@/lib/db";

/**
 * Loads what each part's sessions gave it, and returns the step that adds the figure to a list of
 * them, so the parts of many projects take one query between them. Added up in the database, so
 * the answer does not grow with every session logged. Another user's part reads 0.
 */
export async function loadPartStitches(userId: string, parts: { id: string }[]) {
  const partIds = [...new Set(parts.map(({ id }) => id))];
  const sums =
    partIds.length === 0
      ? []
      : await prisma.stitchSessionPart.groupBy({
          by: ["partId"],
          where: { partId: { in: partIds }, part: { project: { userId } } },
          _sum: { stitches: true },
        });
  const stitched = new Map(sums.map(({ partId, _sum }) => [partId, _sum.stitches ?? 0]));

  return <Part extends { id: string }>(some: Part[]) =>
    some.map((part) => ({ ...part, stitched: stitched.get(part.id) ?? 0 }));
}
