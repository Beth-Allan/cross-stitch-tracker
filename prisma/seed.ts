/**
 * Fills a fresh database: the brands no migration creates, then every catalogue fixture through the
 * same loader the deploy step runs (`prisma/catalogues/`), so a seeded database and a deployed one
 * hold the same rows. Safe to re-run: brands are upserted unchanged, and the loader only inserts
 * what is missing, so a re-run never rewrites a name or colour Beth has edited.
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import { join } from "node:path";
import { applyCatalogues } from "./catalogues/load-catalogues";
import { neonClient } from "./catalogues/neon";
import { seedBrands } from "./catalogues/seed-brands";

async function main() {
  // The variable `prisma.config.ts` names, so the seed fills the database the migrations ran on
  const directUrl = process.env.DIRECT_URL;
  if (!directUrl) throw new Error("DIRECT_URL is not set. Check your .env.local file.");
  const prisma = neonClient(directUrl);
  try {
    await seedBrands(prisma);
    await applyCatalogues(prisma, join(process.cwd(), "prisma/fixtures"), console.log);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error("Seed failed:", e);
  process.exit(1);
});
