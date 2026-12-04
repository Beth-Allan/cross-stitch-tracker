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

const prisma = neonClient(process.env.DATABASE_URL!);

async function main() {
  const dmc = await prisma.supplyBrand.upsert({
    where: { name: "DMC" },
    update: {},
    create: { name: "DMC", website: "https://www.dmc.com", supplyType: "THREAD" },
  });

  // DMC's one line, as migrations 20261031120000_thread_lines and
  // 20261101185151_the_length_beth_cuts fill it in: an 8 m skein of six-strand floss, cut at 24
  // inches (THR-008, THR-016). A brand's only line carries no name.
  await prisma.threadLine.upsert({
    where: { brandId_name: { brandId: dmc.id, name: "" } },
    update: {},
    create: {
      brandId: dmc.id,
      skeinLengthMm: 8000,
      strandStructure: "SIX_STRAND",
      cutLengthInches: 24,
    },
  });

  // The bead maker whose catalogue loads under this name. No migration creates it.
  await prisma.supplyBrand.upsert({
    where: { name: "Mill Hill" },
    update: {},
    create: { name: "Mill Hill", supplyType: "BEAD" },
  });

  await applyCatalogues(prisma, join(process.cwd(), "prisma/fixtures"), console.log);
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error("Seed failed:", e);
    prisma.$disconnect();
    process.exit(1);
  });
