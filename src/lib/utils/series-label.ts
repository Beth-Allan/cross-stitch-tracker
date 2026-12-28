/** "Mini Bottles series", without doubling the word for a series already named that way. */
export function seriesLabel(name: string): string {
  return /\bseries$/i.test(name) ? name : `${name} series`;
}
