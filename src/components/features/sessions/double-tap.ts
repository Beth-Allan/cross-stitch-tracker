/** Long enough for the second tap of a double tap, too short to have read the question. */
const DOUBLE_TAP_MS = 500;

/** Whether a press comes too soon after a question was put on screen to be an answer to it. */
export function isDoubleTap(askedAt: number): boolean {
  return Date.now() - askedAt < DOUBLE_TAP_MS;
}
