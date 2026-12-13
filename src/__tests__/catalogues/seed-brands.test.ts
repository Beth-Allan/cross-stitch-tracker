import { describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { usableInchesPerSkein } from "@/lib/utils/skein-calculator";
import { seedBrands } from "../../../prisma/catalogues/seed-brands";

type Brand = { id: string; name: string; supplyType: string; website: string | null };
type Line = {
  id: string;
  brandId: string;
  name: string;
  skeinLengthMm: number | null;
  strandStructure: string | null;
  cutLengthInches: number | null;
};

/**
 * Just enough of a database for the two kinds of upsert `seedBrands` makes, with the schema's own unique
 * keys (`SupplyBrand.name`, `ThreadLine` by brand and name) and its blank default line name, so a
 * second run meets the rows the first one made.
 */
function fakeDb() {
  const brands: Brand[] = [];
  const lines: Line[] = [];
  let nextId = 1;
  const db = {
    supplyBrand: {
      async upsert(args: {
        where: { name: string };
        update: Partial<Brand>;
        create: Omit<Brand, "id" | "website"> & { website?: string };
      }) {
        const found = brands.find((b) => b.name === args.where.name);
        if (found) return Object.assign(found, args.update);
        const row = { id: `brand-${nextId++}`, website: null, ...args.create };
        brands.push(row);
        return row;
      },
    },
    threadLine: {
      async upsert(args: {
        where: { brandId_name: { brandId: string; name: string } };
        update: Partial<Line>;
        create: Omit<Line, "id" | "name"> & { name?: string };
      }) {
        const { brandId, name } = args.where.brandId_name;
        const found = lines.find((l) => l.brandId === brandId && l.name === name);
        if (found) return Object.assign(found, args.update);
        const row = { id: `line-${nextId++}`, name: "", ...args.create };
        lines.push(row);
        return row;
      },
    },
  };
  return { db: db as unknown as PrismaClient, brands, lines };
}

describe("seedBrands", () => {
  it("gives DMC its unnamed line and a Light Effects line the calculator credits with 240 inches a skein, and a second run changes nothing", async () => {
    const { db, brands, lines } = fakeDb();

    await seedBrands(db);
    const dmc = brands.find((b) => b.name === "DMC");
    const dmcLines = lines
      .filter((l) => l.brandId === dmc?.id)
      .map(({ name, skeinLengthMm, strandStructure, cutLengthInches }) => ({
        name,
        skeinLengthMm,
        strandStructure,
        cutLengthInches,
      }));
    expect(dmcLines).toEqual(
      expect.arrayContaining([
        { name: "", skeinLengthMm: 8000, strandStructure: "SIX_STRAND", cutLengthInches: 24 },
        {
          name: "Light Effects",
          skeinLengthMm: 8000,
          strandStructure: "SIX_STRAND",
          cutLengthInches: 15,
        },
      ]),
    );
    expect(dmcLines).toHaveLength(2);

    const lightEffects = lines.find((l) => l.brandId === dmc?.id && l.name === "Light Effects");
    // THR-021, worked by hand: 8000 mm holds 20 whole 15-inch cuts, 12 inches stitched from each.
    expect(usableInchesPerSkein(lightEffects!.skeinLengthMm!, lightEffects!.cutLengthInches!)).toBe(
      240,
    );

    const afterFirst = structuredClone({ brands, lines });
    await seedBrands(db);
    expect({ brands, lines }).toEqual(afterFirst);
  });
});
