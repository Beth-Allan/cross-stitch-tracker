/**
 * What a stitches or need box holds, as a whole number. A part is rounded up, so a need typed
 * as 2.1 skeins never buys two; a blank box is NaN, not 0.
 */
export function roundedUp(typed: string): number {
  return typed.trim() === "" ? NaN : Math.ceil(Number(typed));
}
