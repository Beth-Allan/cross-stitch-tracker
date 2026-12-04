/**
 * The deploy step's and the seed's way in: a Prisma Client on Neon, built here rather than taken
 * from `@/lib/db`, whose lazy singleton reads the app's runtime URL. I/O only; the loader's
 * decisions live in `load-catalogues.ts`, where they are tested.
 */
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../../src/generated/prisma/client";
import { applyCatalogues, reason } from "./load-catalogues";

export function neonClient(connectionString: string): PrismaClient {
  return new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });
}

/** Applies every fixture in `folder` to the database at `connectionString`. Never throws. */
export async function applyCataloguesToNeon(
  connectionString: string,
  folder: string,
  log: (message: string) => void,
): Promise<void> {
  let db: PrismaClient | undefined;
  try {
    db = neonClient(connectionString);
    await applyCatalogues(db, folder, log);
  } catch (error) {
    log(`[catalogue] stopped: ${reason(error)}`);
  } finally {
    await db?.$disconnect().catch(() => undefined);
  }
}
