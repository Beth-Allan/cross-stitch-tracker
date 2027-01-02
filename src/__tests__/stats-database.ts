import { readdirSync, readFileSync } from "node:fs";
import { createServer, type AddressInfo } from "node:net";
import { join } from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { startPrismaDevServer } from "@prisma/dev";
import { PrismaClient } from "@/generated/prisma/client";

const MIGRATIONS_DIR = join(process.cwd(), "prisma/migrations");

export interface SeedSession {
  /** Any instant: a bare `YYYY-MM-DD` is stored as that date's UTC midnight, as the app does. */
  date: string;
  stitchCount: number;
  /** Names the project and its chart; both are created on first use. */
  project?: string;
  userId?: string;
}

/** Ports are asked of the system, so test files running side by side never pick the same one. */
async function freePorts(count: number): Promise<number[]> {
  const servers = await Promise.all(
    Array.from(
      { length: count },
      () =>
        new Promise<ReturnType<typeof createServer>>((resolve, reject) => {
          const server = createServer();
          server.once("error", reject);
          server.listen(0, "127.0.0.1", () => resolve(server));
        }),
    ),
  );
  const ports = servers.map((server) => (server.address() as AddressInfo).port);
  await Promise.all(servers.map((server) => new Promise((done) => server.close(done))));
  return ports;
}

/**
 * A throwaway Postgres built from the real migrations, for the stats queries whose arithmetic
 * happens in the database: a mocked client would only hand back the answer the test wrote.
 *
 * `rowsBefore` writes rows just before one named migration runs, for a test of what that migration
 * does to rows already there. They are SQL, because the client only knows the finished schema.
 */
export async function startStatsDatabase(rowsBefore?: { migration: string; sql: string[] }) {
  const [port, databasePort, shadowDatabasePort, streamsPort] = await freePorts(4);
  const server = await startPrismaDevServer({
    persistenceMode: "stateless",
    port,
    databasePort,
    shadowDatabasePort,
    streamsPort,
  });

  const base = new PrismaClient({
    adapter: new PrismaPg({ connectionString: server.database.connectionString, max: 1 }),
  });

  const migrations = readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  if (rowsBefore && !migrations.includes(rowsBefore.migration)) {
    throw new Error(`No migration is named ${rowsBefore.migration}`);
  }
  for (const name of migrations) {
    if (name === rowsBefore?.migration) {
      for (const statement of rowsBefore.sql) await base.$executeRawUnsafe(statement);
    }
    await base.$executeRawUnsafe(readFileSync(join(MIGRATIONS_DIR, name, "migration.sql"), "utf8"));
  }

  let largestRead = 0;
  let queries = 0;
  const prisma = base.$extends({
    query: {
      async $allOperations({ args, query }) {
        queries += 1;
        const result: unknown = await query(args);
        if (Array.isArray(result)) largestRead = Math.max(largestRead, result.length);
        return result;
      },
    },
  });

  return {
    prisma,

    /** The most rows any one query has handed back to the app since the last `reset`. */
    largestRead: () => largestRead,

    /** How many queries the app has made since the last `reset`. */
    queries: () => queries,

    async reset() {
      await base.chart.deleteMany();
      await base.projectGroup.deleteMany();
      largestRead = 0;
      queries = 0;
    },

    async seed(sessions: SeedSession[]) {
      for (const { date, stitchCount, project = "p1", userId = "user-1" } of sessions) {
        await base.chart.upsert({
          where: { id: `chart-${project}` },
          update: {},
          create: {
            id: `chart-${project}`,
            name: `Chart ${project}`,
            project: { create: { id: project, userId } },
          },
        });
        await base.stitchSession.create({
          data: { projectId: project, date: new Date(date), stitchCount },
        });
      }
    },

    async close() {
      await base.$disconnect();
      await server.close();
    },
  };
}

export type StatsDatabase = Awaited<ReturnType<typeof startStatsDatabase>>;
