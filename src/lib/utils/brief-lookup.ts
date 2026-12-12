/**
 * The item-brief lookup (W-14, Beth's ruling D-100): finds one build-plan item's brief, or one
 * numbered protocol section, and returns it verbatim, so a session reads what it needs without
 * searching the whole plan. `scripts/lookup.ts` is the I/O around it.
 */

export interface BriefSource {
  path: string;
  text: string;
}

export type BriefLookup =
  | { found: true; id: string; path: string; line: number; text: string; parentId?: string }
  | { found: false; id: string; nearest: string[] };

export type SectionLookup =
  | { found: true; number: string; line: number; text: string }
  | { found: false; number: string; sections: { number: string; title: string }[] };

interface Section {
  id: string;
  path: string;
  line: number;
  text: string;
}

const NEAREST_COUNT = 6;

/**
 * Splits text into sections at headings of `minLevel` to `maxLevel` hashes, skipping fenced code.
 * Each section runs to the next heading at its own level or above, or one `endsAlsoAt` accepts,
 * with trailing blank lines and a trailing `---` rule dropped.
 */
function sections(
  text: string,
  minLevel: number,
  maxLevel: number,
  endsAlsoAt: (heading: string, level: number) => boolean = () => false,
): { level: number; heading: string; line: number; text: string }[] {
  const lines = text.split("\n");
  const headings: { level: number; heading: string; index: number }[] = [];
  let inFence = false;
  lines.forEach((line, index) => {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
    if (inFence) return;
    const match = /^(#{1,6})\s+(.*)$/.exec(line);
    if (match) headings.push({ level: match[1].length, heading: match[2], index });
  });

  return headings
    .filter((h) => h.level >= minLevel && h.level <= maxLevel)
    .map((h) => {
      const next = headings.find(
        (o) => o.index > h.index && (o.level <= h.level || endsAlsoAt(o.heading, o.level)),
      );
      const body = lines.slice(h.index, next ? next.index : lines.length);
      while (body.length > 1 && /^\s*(---)?\s*$/.test(body[body.length - 1])) body.pop();
      return { level: h.level, heading: h.heading, line: h.index + 1, text: body.join("\n") };
    });
}

/** The item id a brief's heading opens with, or null for a heading that is not an item. */
function headingId(heading: string): string | null {
  const first = heading.split(/\s+/)[0].replace(/[:.,]+$/, "");
  return /\d/.test(first) ? first : null;
}

function briefSections(sources: BriefSource[]): Section[] {
  return sources.flatMap((source) =>
    // A brief also ends at the next item's heading at any brief level: the finished file holds
    // a #### brief straight after a ### one, with no parent heading between them.
    sections(
      source.text,
      3,
      4,
      (heading, level) => level <= 4 && headingId(heading) !== null,
    ).flatMap((s) => {
      const id = headingId(s.heading);
      return id ? [{ id, path: source.path, line: s.line, text: s.text }] : [];
    }),
  );
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** True when `text` names `id` as a whole id, not as the start of a longer one. */
function namesWholeId(text: string, id: string): boolean {
  return new RegExp(`(^|[^\\w-])${escapeRegExp(id)}(?![\\w]|-\\w)`, "i").test(text);
}

function editDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    previous = current;
  }
  return previous[b.length];
}

function commonPrefix(a: string, b: string): number {
  let n = 0;
  while (n < a.length && n < b.length && a[n] === b[n]) n++;
  return n;
}

/**
 * Finds an item's brief in the sources, matching the whole id, case ignored. Where the id has a
 * heading in more than one source, the last source's wins: a finished item's brief moves on to the
 * finished file and leaves only a stub under its heading in the plan (protocol §4). An
 * id with no heading of its own takes the brief of the longest heading id it begins with whose
 * text names it (W-10a inside W-10). A missing id returns the nearest heading ids.
 */
export function lookupBrief(id: string, sources: BriefSource[]): BriefLookup {
  const wanted = id.trim().toUpperCase();
  const all = briefSections(sources);

  const matches = all.filter((s) => s.id.toUpperCase() === wanted);
  const direct = matches[matches.length - 1];
  if (direct) {
    return { found: true, id: direct.id, path: direct.path, line: direct.line, text: direct.text };
  }

  const parent = all
    .filter(
      (s) =>
        wanted.startsWith(s.id.toUpperCase()) &&
        wanted.length > s.id.length &&
        namesWholeId(s.text, wanted),
    )
    .sort((a, b) => b.id.length - a.id.length)[0];
  if (parent) {
    return {
      found: true,
      id: id.trim(),
      parentId: parent.id,
      path: parent.path,
      line: parent.line,
      text: parent.text,
    };
  }

  const ids = [...new Map(all.map((s) => [s.id.toUpperCase(), s.id])).values()];
  const nearest = ids
    .map((candidate, order) => {
      const upper = candidate.toUpperCase();
      return {
        candidate,
        order,
        distance: editDistance(wanted, upper),
        prefix: commonPrefix(wanted, upper),
      };
    })
    .sort((a, b) => a.distance - b.distance || b.prefix - a.prefix || a.order - b.order)
    .slice(0, NEAREST_COUNT)
    .map((n) => n.candidate);
  return { found: false, id: id.trim(), nearest };
}

/** The lookup as printed: a one-line heading naming the place, then the brief verbatim. */
export function formatBriefLookup(result: BriefLookup, sources: BriefSource[]): string {
  if (!result.found) {
    const searched = sources.map((s) => s.path).join(" or ");
    return `No brief for "${result.id}" in ${searched}. Nearest ids: ${result.nearest.join(", ")}\n`;
  }
  const place = `${result.path}:${result.line}`;
  const head = result.parentId
    ? `── ${result.id} has no heading of its own: this is ${result.parentId}'s brief, which holds it · ${place} ──`
    : `── ${result.id} · ${place} ──`;
  return `${head}\n${result.text}\n`;
}

/** Finds one numbered `## N.` section of the protocol; accepts `2`, `§2` or `2.`. */
export function lookupProtocolSection(arg: string, text: string): SectionLookup {
  const number = arg.trim().replace(/^§/, "").replace(/\.$/, "");
  const numbered = sections(text, 2, 2).flatMap((s) => {
    const match = /^(\d+)\.\s+(.*)$/.exec(s.heading);
    return match ? [{ number: match[1], title: match[2], line: s.line, text: s.text }] : [];
  });
  const section = numbered.find((s) => s.number === number);
  if (section) return { found: true, number, line: section.line, text: section.text };
  return {
    found: false,
    number,
    sections: numbered.map((s) => ({ number: s.number, title: s.title })),
  };
}

/** The section as printed: a one-line heading naming the place, then the section verbatim. */
export function formatSectionLookup(result: SectionLookup, path: string): string {
  if (!result.found) {
    const list = result.sections.map((s) => `${s.number} ${s.title}`).join(" · ");
    return `No section "${result.number}" in ${path}. Sections: ${list}\n`;
  }
  return `── protocol §${result.number} · ${path}:${result.line} ──\n${result.text}\n`;
}
