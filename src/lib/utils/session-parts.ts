/** What a session's parts were given between them; the rest of its total was given to no part. */
export function sumOfStitches(parts: { stitches: number }[]): number {
  return parts.reduce((total, { stitches }) => total + stitches, 0);
}
