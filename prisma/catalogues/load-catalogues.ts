/**
 * The catalogue loader: applies the self-describing fixtures in
 * `prisma/fixtures/` to a database after `migrate deploy` (`prisma/migrate-deploy.ts`) and from
 * `prisma/seed.ts`, so a deployed database and a fresh one agree.
 *
 * Its rules, which `prisma/fixtures/README.md` restates for whoever adds a fixture:
 * - **Missing rows only.** It inserts with `skipDuplicates`, so the unique indexes make every run
 *   after the first a no-op. It never updates or deletes a row, so a corrected name in a fixture
 *   never reaches a database by itself, and a mark Beth unticks is never put back.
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

export type CatalogueDb = Pick<PrismaClient, "supplyBrand" | "$transaction">;

export interface CatalogueFile {
  name: string;
  text: string;
}

type Log = (message: string) => void;

/**
 * Rows per `createMany`. A thread row binds eleven values (Prisma fills in `id` and both
 * timestamps itself), so 500 rows is 5,500 — far under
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
  total: number;
}

async function writeFixture(db: CatalogueDb, fixture: CatalogueFixture): Promise<Tally[]> {
  const brand = await resolveBrand(db, fixture);

  if (fixture.supplyType === "BEAD") {
    const rows = fixture.beads.map((bead) => ({ brandId: brand.id, ...bead }));
    return db.$transaction(
      async (tx) => {
        let added = 0;
        for (const data of chunks(rows)) {
          added += (await tx.bead.createMany({ data, skipDuplicates: true })).count;
        }
        return [{ label: fixture.brand, added, total: rows.length }];
      },
      { timeout: TRANSACTION_TIMEOUT_MS },
    );
  }

  const lines = fixture.lines.map((line) => {
    const found = brand.threadLines.find((candidate) => candidate.name === line.line);
    if (!found) throw new Skip(`no line "${line.line}" under brand "${brand.name}"`);
    return {
      name: line.line,
      rows: line.threads.map((thread) => ({ brandId: brand.id, lineId: found.id, ...thread })),
    };
  });

  return db.$transaction(
    async (tx) => {
      const tallies: Tally[] = [];
      for (const line of lines) {
        let added = 0;
        for (const data of chunks(line.rows)) {
          added += (await tx.thread.createMany({ data, skipDuplicates: true })).count;
        }
        tallies.push({
          label: `${fixture.brand} · "${line.name}"`,
          added,
          total: line.rows.length,
        });
      }
      return tallies;
    },
    { timeout: TRANSACTION_TIMEOUT_MS },
  );
}

function counts({ label, added, total }: Tally): string {
  return `[catalogue] ${label}: ${added} added, ${total - added} already present`;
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

  for (const fixture of fixtures) {
    let tallies: Tally[];
    try {
      tallies = await writeFixture(db, fixture);
    } catch (error) {
      const why = error instanceof Skip ? error.message : `the write failed: ${reason(error)}`;
      log(`[catalogue] ${fixture.brand}: skipped — ${why}`);
      continue;
    }
    if (tallies.length === 1) {
      log(counts({ ...tallies[0], label: fixture.brand }));
      continue;
    }
    for (const tally of tallies) log(counts(tally));
    log(
      counts({
        label: fixture.brand,
        added: tallies.reduce((sum, tally) => sum + tally.added, 0),
        total: tallies.reduce((sum, tally) => sum + tally.total, 0),
      }),
    );
  }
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
