/**
 * How many of a project's parts are finished, to go and still to come. They count against the
 * number she expects, or the parts entered where she gave none or more are in than she expected,
 * so no figure goes below 0.
 */
export function partsTally(parts: { finishedAt: Date | null }[], partsExpected: number | null) {
  const all = Math.max(partsExpected ?? 0, parts.length);
  const finished = parts.filter(({ finishedAt }) => finishedAt !== null).length;
  return { finished, all, toGo: all - finished, toCome: all - parts.length };
}
