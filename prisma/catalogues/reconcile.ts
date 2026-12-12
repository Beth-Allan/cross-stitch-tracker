/**
 * How the catalogue loader matches a fixture's colours to the rows already in a line or brand
 * (Beth's ruling: the list is the truth): one plan per line, worked out before anything is
 * written, so the write path only carries it out.
 */

/**
 * The form of a code the loader compares. It ignores case and every space and nothing else,
 * because those are the only two differences no fixture holds two real colours apart by (DMC's
 * 495 codes and every code on Kreinik's chart, searched 2026-12-12). Leading zeros are kept on
 * Beth's word: Kreinik's chart text holds 1, 01 and 001, and 5, 05 and 005, not ruled out as
 * separate numbers, so dropping them could join two colours (`prisma/fixtures/README.md`, "How a
 * code is matched").
 */
export function matchKey(code: string): string {
  return code.toUpperCase().replace(/\s+/g, "");
}

export interface ExistingRow {
  id: string;
  code: string;
  fromCatalogue: boolean;
}

export interface WantedRow {
  code: string;
  /** Codes this colour was listed under before a correction; the row still holding one is moved. */
  formerCodes?: string[];
}

export interface CataloguePlan<W extends WantedRow> {
  /** Colours no row matches, to be added and marked as from the list. */
  insert: W[];
  /** Rows whose code is rewritten to the list's spelling, and marked. */
  moves: { id: string; from: string; to: string }[];
  /** Rows already holding the list's exact code that lack the mark. */
  mark: string[];
  /** Marked rows the list no longer names, which become editable like a hand-entered colour. */
  unmark: string[];
  /** Colours more than one row matches; nothing is written for them. */
  ambiguous: { code: string; matches: string[] }[];
}

/**
 * Matches each wanted colour to at most one existing row: by its own code first, then by a former
 * code. Among near-duplicates, the one row holding the list's exact code wins; otherwise a colour
 * two rows match is left alone, and so are both rows, for a person to sort out.
 * The fixture schema guarantees no two wanted codes or former codes in one line share a key, so no
 * row is claimed twice.
 */
export function planCatalogue<W extends WantedRow>(
  existing: ExistingRow[],
  wanted: W[],
): CataloguePlan<W> {
  const byKey = new Map<string, ExistingRow[]>();
  for (const row of existing) {
    const key = matchKey(row.code);
    byKey.set(key, [...(byKey.get(key) ?? []), row]);
  }

  const plan: CataloguePlan<W> = { insert: [], moves: [], mark: [], unmark: [], ambiguous: [] };
  const claimed = new Set<string>();

  for (const colour of wanted) {
    let candidates = byKey.get(matchKey(colour.code)) ?? [];
    const exact = candidates.filter((row) => row.code === colour.code);
    if (candidates.length > 1 && exact.length === 1) candidates = exact;
    if (candidates.length === 0) {
      candidates = (colour.formerCodes ?? []).flatMap((code) => byKey.get(matchKey(code)) ?? []);
    }

    if (candidates.length === 0) {
      plan.insert.push(colour);
      continue;
    }
    for (const row of candidates) claimed.add(row.id);
    if (candidates.length > 1) {
      plan.ambiguous.push({ code: colour.code, matches: candidates.map((row) => row.code) });
      continue;
    }

    const [row] = candidates;
    if (row.code !== colour.code) {
      plan.moves.push({ id: row.id, from: row.code, to: colour.code });
    } else if (!row.fromCatalogue) {
      plan.mark.push(row.id);
    }
  }

  plan.unmark = existing
    .filter((row) => row.fromCatalogue && !claimed.has(row.id))
    .map((row) => row.id);
  return plan;
}
