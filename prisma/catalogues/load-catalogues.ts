/**
 * The catalogue loader: applies the self-describing fixtures in
 * `prisma/fixtures/` to a database after `migrate deploy` (`prisma/migrate-deploy.ts`) and from
 * `prisma/seed.ts`, so a deployed database and a fresh one agree.
 *
 * Its rules, which `prisma/fixtures/README.md` restates for whoever adds a fixture:
 * - **The list is the truth for a colour's code.** Each line's rows are matched to its
 *   fixture by code, case and spaces aside (`reconcile.ts`): a missing colour is added, a row whose
 *   code differs only in that way, or that a corrected colour names in `formerCodes`, is moved to
 *   the list's spelling, and every matched row carries the "from the list" mark. A marked row the
 *   list no longer names loses the mark. A colour two rows match is left alone, with a log line.
 *   Every run after the first is therefore a no-op.
 * - **It never deletes a row, and changes nothing but a code and the mark**, so a corrected name
 *   in a fixture never reaches a database by itself, and a discontinued mark Beth unticks is never
 *   put back.
 * - **It never creates a brand or a line**, and finds them by name: exactly one brand of the
 *   fixture's supply type, its name compared case aside (names are unique only case-sensitively),
 *   and every named line under it, compared exactly.
 * - **It never fails a build.** A fixture it cannot place is skipped with a logged reason and the
 *   next one is tried: a missing catalogue is a smaller harm than a red production deploy.
 * - **Everything is checked before anything is written.** Every file is parsed first; each
 *   fixture's brand and lines are resolved before its one transaction opens.
 *
 * It takes its Prisma Client as an argument, so the deploy step and the seed hand it a Neon client
 * and a rehearsal can hand it one on a plain Postgres. Nothing it logs carries a database URL.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { PrismaClient } from "../../src/generated/prisma/client";
import { catalogueFixtureSchema, type CatalogueFixture } from "./fixture-schema";
import { planCatalogue, type ExistingRow, type WantedRow } from "./reconcile";

export type CatalogueDb = Pick<PrismaClient, "supplyBrand" | "thread" | "bead" | "$transaction">;

/** The thread lines and bead brands fixtures in this run resolved, whether or not their write ran. */
interface Claimed {
  lines: Set<string>;
  beadBrands: Set<string>;
}

export interface CatalogueFile {
  name: string;
  text: string;
}

type Log = (message: string) => void;

/**
 * Rows per `createMany`. A thread row binds twelve values (Prisma fills in `id` and both
 * timestamps itself), so 500 rows is 6,000 — far under
 * Postgres's limit of 65,535 and Prisma 7's own split at 32,766 — while a 1,000-row catalogue still
 * goes in as two statements.
 */
const CHUNK_SIZE = 500;

/** Writing a few thousand rows over Neon's WebSocket can outlast Prisma's 5-second default. */
const TRANSACTION_TIMEOUT_MS = 60_000;

/**
 * How long the deploy waits for the whole load. A database that never answers would otherwise hold
 * the build until Vercel's own limit; three minutes leaves room for several fixtures' transactions.
 * Giving up loses nothing, because the next deploy adds whatever is still missing.
 */
export const CATALOGUE_TIME_LIMIT_MS = 180_000;

class Skip extends Error {}

function withoutUrls(message: string): string {
  return message.replace(/postgres(?:ql)?:\/\/\S+/gi, "[database URL]");
}

/** An error's message with any database URL taken out, safe for a build log. */
export function reason(error: unknown): string {
  return withoutUrls(error instanceof Error ? error.message : String(error));
}

function parse(file: CatalogueFile, log: Log): CatalogueFixture | null {
  let json: unknown;
  try {
    json = JSON.parse(file.text);
  } catch (error) {
    log(`[catalogue] ${file.name}: skipped — not valid JSON: ${reason(error)}`);
    return null;
  }
  const result = catalogueFixtureSchema.safeParse(json);
  if (!result.success) {
    const issue = result.error.issues[0];
    const where = issue.path.length > 0 ? issue.path.join(".") : "the top level";
    log(
      `[catalogue] ${file.name}: skipped — fails the fixture schema at ${where}: ${issue.message}`,
    );
    return null;
  }
  return result.data;
}

async function resolveBrand(db: CatalogueDb, fixture: CatalogueFixture) {
  let matches;
  try {
    matches = await db.supplyBrand.findMany({
      where: { name: { equals: fixture.brand, mode: "insensitive" } },
      select: {
        id: true,
        name: true,
        supplyType: true,
        threadLines: { select: { id: true, name: true } },
      },
    });
  } catch (error) {
    throw new Skip(`the lookup failed: ${reason(error)}`);
  }
  const ofType = matches.filter((brand) => brand.supplyType === fixture.supplyType);
  if (ofType.length === 1) return ofType[0];
  if (ofType.length > 1) {
    throw new Skip(
      `${ofType.length} brands match "${fixture.brand}"; rename one so exactly one does`,
    );
  }
  if (matches.length > 0) {
    throw new Skip(
      `brand "${matches[0].name}" is a ${matches[0].supplyType} brand, not ${fixture.supplyType}`,
    );
  }
  throw new Skip(`no brand "${fixture.brand}"`);
}

function chunks<T>(rows: T[]): T[][] {
  const result: T[][] = [];
  for (let start = 0; start < rows.length; start += CHUNK_SIZE) {
    result.push(rows.slice(start, start + CHUNK_SIZE));
  }
  return result;
}

interface Tally {
  label: string;
  added: number;
  moved: number;
  marked: number;
  unmarked: number;
  total: number;
  /** Colours left alone because more than one row matches them, one log line each. */
  leftAlone: string[];
}

/** The calls one table's rows need, so threads and beads share a single write path. */
interface Table<Row> {
  findMany(args: object): Promise<Row[]>;
  createMany(args: { data: object[]; skipDuplicates: true }): Promise<{ count: number }>;
  update(args: { where: { id: string }; data: object }): Promise<unknown>;
  updateMany(args: { where: { id: { in: string[] } }; data: object }): Promise<unknown>;
}

interface Scope<Row, W> {
  label: string;
  table: Table<Row>;
  where: object;
  codeField: "colorCode" | "productCode";
  /** Each fixture row with its code, and the database row it becomes when added. */
  wanted: (WantedRow & { data: W })[];
  existing: (row: Row) => ExistingRow;
}

async function reconcileScope<Row, W extends object>(scope: Scope<Row, W>): Promise<Tally> {
  const { table, codeField } = scope;
  const rows = await table.findMany({
    where: scope.where,
    select: { id: true, [codeField]: true, fromCatalogue: true },
  });
  const plan = planCatalogue(rows.map(scope.existing), scope.wanted);

  for (const move of plan.moves) {
    await table.update({
      where: { id: move.id },
      data: { [codeField]: move.to, fromCatalogue: true },
    });
  }
  if (plan.mark.length > 0) {
    await table.updateMany({ where: { id: { in: plan.mark } }, data: { fromCatalogue: true } });
  }
  if (plan.unmark.length > 0) {
    await table.updateMany({
      where: { id: { in: plan.unmark } },
      data: { fromCatalogue: false },
    });
  }
  let added = 0;
  for (const data of chunks(plan.insert.map((colour) => colour.data))) {
    added += (await table.createMany({ data, skipDuplicates: true })).count;
  }

  return {
    label: scope.label,
    added,
    moved: plan.moves.length,
    marked: plan.mark.length,
    unmarked: plan.unmark.length,
    total: scope.wanted.length - plan.ambiguous.length,
    leftAlone: plan.ambiguous.map(
      ({ code, matches }) =>
        `"${code}" left alone — ${matches.length} rows match it (${matches.join(", ")})`,
    ),
  };
}

/**
 * Writes one fixture. `claimed` holds the bead brands and thread lines earlier fixtures in the run
 * loaded: a second file for one of them is skipped, because each file unmarks what it does not
 * name, so two files over one line would undo each other's marks on every deploy.
 */
async function writeFixture(
  db: CatalogueDb,
  fixture: CatalogueFixture,
  claimed: Claimed,
): Promise<Tally[]> {
  const brand = await resolveBrand(db, fixture);
  const options = { timeout: TRANSACTION_TIMEOUT_MS };

  if (fixture.supplyType === "BEAD") {
    if (claimed.beadBrands.has(brand.id)) {
      throw new Skip("its beads are claimed by an earlier fixture in this run; one file per brand");
    }
    claimed.beadBrands.add(brand.id);
    return db.$transaction(async (tx) => {
      const tally = await reconcileScope({
        label: fixture.brand,
        table: tx.bead as unknown as Table<{
          id: string;
          productCode: string;
          fromCatalogue: boolean;
        }>,
        where: { brandId: brand.id },
        codeField: "productCode",
        wanted: fixture.beads.map(({ formerCodes, ...bead }) => ({
          code: bead.productCode,
          formerCodes,
          data: { brandId: brand.id, ...bead, fromCatalogue: true },
        })),
        existing: (row) => ({
          id: row.id,
          code: row.productCode,
          fromCatalogue: row.fromCatalogue,
        }),
      });
      return [tally];
    }, options);
  }

  const lines = fixture.lines.map((line) => {
    const found = brand.threadLines.find((candidate) => candidate.name === line.line);
    if (!found) throw new Skip(`no line "${line.line}" under brand "${brand.name}"`);
    return { name: line.line, id: found.id, threads: line.threads };
  });
  const taken = lines.find((line) => claimed.lines.has(line.id));
  if (taken) {
    throw new Skip(
      `line "${taken.name}" is claimed by an earlier fixture in this run; one file per line`,
    );
  }
  for (const line of lines) claimed.lines.add(line.id);

  return db.$transaction(async (tx) => {
    const tallies: Tally[] = [];
    for (const line of lines) {
      tallies.push(
        await reconcileScope({
          label: `${fixture.brand} · "${line.name}"`,
          table: tx.thread as unknown as Table<{
            id: string;
            colorCode: string;
            fromCatalogue: boolean;
          }>,
          where: { lineId: line.id },
          codeField: "colorCode",
          wanted: line.threads.map(({ formerCodes, ...thread }) => ({
            code: thread.colorCode,
            formerCodes,
            data: { brandId: brand.id, lineId: line.id, ...thread, fromCatalogue: true },
          })),
          existing: (row) => ({
            id: row.id,
            code: row.colorCode,
            fromCatalogue: row.fromCatalogue,
          }),
        }),
      );
    }
    return tallies;
  }, options);
}

function counts({ label, added, moved, marked, unmarked, total }: Tally): string {
  const parts = [`${added} added`];
  if (moved > 0) parts.push(`${moved} moved`);
  parts.push(`${total - added - moved} already present`);
  if (marked > 0) parts.push(`${marked} marked as from the list`);
  if (unmarked > 0) parts.push(`${unmarked} no longer on the list`);
  return `[catalogue] ${label}: ${parts.join(", ")}`;
}

/**
 * Takes the mark off every row in a thread line or bead brand that no fixture in this run covers,
 * such as a colour moved to another brand in the app, or a line whose fixture was removed or no
 * longer resolves after a rename. A covered line whose write failed keeps its marks. Never throws.
 */
async function unmarkOutsideEveryList(db: CatalogueDb, claimed: Claimed, log: Log) {
  try {
    const threads = await db.thread.updateMany({
      where: { fromCatalogue: true, lineId: { notIn: [...claimed.lines] } },
      data: { fromCatalogue: false },
    });
    const beads = await db.bead.updateMany({
      where: { fromCatalogue: true, brandId: { notIn: [...claimed.beadBrands] } },
      data: { fromCatalogue: false },
    });
    const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
    if (threads.count > 0) {
      log(`[catalogue] ${plural(threads.count, "thread")} outside every list unmarked`);
    }
    if (beads.count > 0) {
      log(`[catalogue] ${plural(beads.count, "bead")} outside every list unmarked`);
    }
  } catch (error) {
    log(`[catalogue] could not unmark rows outside every list: ${reason(error)}`);
  }
}

/** Applies already-read fixture files. Never throws: every failure is a logged skip. */
export async function loadCatalogues(
  db: CatalogueDb,
  files: CatalogueFile[],
  log: Log,
): Promise<void> {
  const fixtures = files
    .map((file) => parse(file, log))
    .filter((fixture): fixture is CatalogueFixture => fixture !== null);
  const claimed: Claimed = { lines: new Set(), beadBrands: new Set() };

  for (const fixture of fixtures) {
    let tallies: Tally[];
    try {
      tallies = await writeFixture(db, fixture, claimed);
    } catch (error) {
      const why = error instanceof Skip ? error.message : `the write failed: ${reason(error)}`;
      log(`[catalogue] ${fixture.brand}: skipped — ${why}`);
      continue;
    }
    for (const tally of tallies) {
      const where = tallies.length === 1 ? fixture.brand : tally.label;
      for (const line of tally.leftAlone) log(`[catalogue] ${where}: ${line}`);
    }
    if (tallies.length === 1) {
      log(counts({ ...tallies[0], label: fixture.brand }));
      continue;
    }
    for (const tally of tallies) log(counts(tally));
    const sum = (field: "added" | "moved" | "marked" | "unmarked" | "total") =>
      tallies.reduce((total, tally) => total + tally[field], 0);
    log(
      counts({
        label: fixture.brand,
        added: sum("added"),
        moved: sum("moved"),
        marked: sum("marked"),
        unmarked: sum("unmarked"),
        total: sum("total"),
        leftAlone: [],
      }),
    );
  }
  await unmarkOutsideEveryList(db, claimed, log);
}

/** Reads every `.json` file in `folder`, in name order, and loads them. Never throws. */
export async function applyCatalogues(db: CatalogueDb, folder: string, log: Log): Promise<void> {
  let files: CatalogueFile[];
  try {
    files = readdirSync(folder)
      .filter((name) => name.endsWith(".json"))
      .sort()
      .map((name) => ({ name, text: readFileSync(join(folder, name), "utf8") }));
  } catch (error) {
    log(`[catalogue] stopped before loading anything: ${reason(error)}`);
    return;
  }
  if (files.length === 0) {
    log("[catalogue] no fixtures found");
    return;
  }
  await loadCatalogues(db, files, log);
}

/** Waits for `work` until it settles or `ms` pass, whichever is first. Never throws. */
export async function withinTimeLimit(work: Promise<void>, ms: number, log: Log): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timedOut = new Promise<void>((resolve) => {
    timer = setTimeout(() => {
      log(
        `[catalogue] stopped: no answer within ${ms / 1000} seconds; the next deploy adds what is missing`,
      );
      resolve();
    }, ms);
  });
  try {
    await Promise.race([work, timedOut]);
  } catch (error) {
    log(`[catalogue] stopped: ${reason(error)}`);
  } finally {
    clearTimeout(timer);
  }
}
