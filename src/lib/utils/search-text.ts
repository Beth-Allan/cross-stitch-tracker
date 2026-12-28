/**
 * Text as a search compares it: no space around it, no capitals, and a curly apostrophe read as
 * the straight one a keyboard types ("Queen Anne’s Lace" is printed with a curly one). Apply it to
 * both sides of a comparison.
 */
export function searchText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'");
}
