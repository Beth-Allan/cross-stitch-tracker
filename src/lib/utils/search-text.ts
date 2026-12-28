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

/** Whether a supply's number or name holds the text as it was typed. */
export function numberOrNameHolds(supply: { code: string; name: string }, query: string): boolean {
  const text = searchText(query);
  return searchText(supply.code).includes(text) || searchText(supply.name).includes(text);
}
