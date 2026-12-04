import type { PrismaClient } from "../../src/generated/prisma/client";

/**
 * The brands no migration creates, upserted unchanged so a re-run touches nothing: DMC with its one
 * line, and Mill Hill. `prisma/seed.ts` runs it before the loader; a rehearsal on a plain Postgres
 * runs exactly this step.
 */
export async function seedBrands(db: PrismaClient): Promise<void> {
  const dmc = await db.supplyBrand.upsert({
    where: { name: "DMC" },
    update: {},
    create: { name: "DMC", website: "https://www.dmc.com", supplyType: "THREAD" },
  });

  // DMC's one line, as migrations 20261031120000_thread_lines and
  // 20261101185151_the_length_beth_cuts fill it in: an 8 m skein of six-strand floss, cut at 24
  // inches (THR-008, THR-016). A brand's only line carries no name.
  await db.threadLine.upsert({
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
  await db.supplyBrand.upsert({
    where: { name: "Mill Hill" },
    update: {},
    create: { name: "Mill Hill", supplyType: "BEAD" },
  });
}
