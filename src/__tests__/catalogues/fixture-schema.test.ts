import { describe, expect, it } from "vitest";
import { catalogueFixtureSchema } from "../../../prisma/catalogues/fixture-schema";

function threadFixture(threads: unknown[], line = "") {
  return { brand: "DMC", supplyType: "THREAD", lines: [{ line, threads }] };
}

const goldThread = {
  colorCode: "002",
  colorName: "Gold",
  hexColor: null,
  colorFamily: null,
};

describe("catalogueFixtureSchema", () => {
  it("accepts a thread fixture whose colours have no published value", () => {
    const result = catalogueFixtureSchema.safeParse(threadFixture([goldThread], "Fine #8 Braid"));
    expect(result.success).toBe(true);
  });

  it("accepts a bead fixture with a line on each bead and no published colour", () => {
    const result = catalogueFixtureSchema.safeParse({
      brand: "Mill Hill",
      supplyType: "BEAD",
      beads: [
        {
          productCode: "00123",
          colorName: "Cream",
          hexColor: null,
          colorFamily: null,
          line: "Glass Seed Beads",
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("refuses a row missing its name", () => {
    const result = catalogueFixtureSchema.safeParse(
      threadFixture([{ colorCode: "310", hexColor: "#000000", colorFamily: "BLACK" }]),
    );
    expect(result.success).toBe(false);
  });

  it("refuses a malformed colour value", () => {
    const result = catalogueFixtureSchema.safeParse(
      threadFixture([{ ...goldThread, hexColor: "gold" }]),
    );
    expect(result.success).toBe(false);
  });

  it("refuses a key the schema does not know, so a misspelled field cannot be dropped silently", () => {
    const result = catalogueFixtureSchema.safeParse(
      threadFixture([{ ...goldThread, substitute: "Usual swap: 3813" }]),
    );
    expect(result.success).toBe(false);
  });

  it("refuses a fixture of an unknown supply type", () => {
    const result = catalogueFixtureSchema.safeParse({
      brand: "DMC",
      supplyType: "FABRIC",
      lines: [],
    });
    expect(result.success).toBe(false);
  });

  it("trims codes and names", () => {
    const result = catalogueFixtureSchema.parse(
      threadFixture([{ ...goldThread, colorCode: " 002 ", colorName: "Gold " }]),
    );
    if (result.supplyType !== "THREAD") throw new Error("expected a thread fixture");
    expect(result.lines[0].threads[0]).toMatchObject({ colorCode: "002", colorName: "Gold" });
  });

  it("refuses two codes in one line that are the same once trimmed", () => {
    const result = catalogueFixtureSchema.safeParse(
      threadFixture([goldThread, { ...goldThread, colorCode: "002 " }]),
    );
    expect(result.success).toBe(false);
  });

  it("allows one code in two different lines", () => {
    const result = catalogueFixtureSchema.safeParse({
      brand: "Kreinik",
      supplyType: "THREAD",
      lines: [
        { line: "Fine #8 Braid", threads: [goldThread] },
        { line: "Blending Filament", threads: [goldThread] },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("refuses the same line named twice", () => {
    const result = catalogueFixtureSchema.safeParse({
      brand: "Kreinik",
      supplyType: "THREAD",
      lines: [
        { line: "Fine #8 Braid", threads: [goldThread] },
        { line: "Fine #8 Braid", threads: [{ ...goldThread, colorCode: "001" }] },
      ],
    });
    expect(result.success).toBe(false);
  });

  it("refuses two beads with the same code", () => {
    const bead = { productCode: "00123", colorName: "Cream", hexColor: null, colorFamily: null };
    const result = catalogueFixtureSchema.safeParse({
      brand: "Mill Hill",
      supplyType: "BEAD",
      beads: [bead, { ...bead, productCode: " 00123" }],
    });
    expect(result.success).toBe(false);
  });

  describe("the discontinued mark's two keys", () => {
    it("are optional", () => {
      const parsed = catalogueFixtureSchema.parse(threadFixture([goldThread]));
      if (parsed.supplyType !== "THREAD") throw new Error("expected a thread fixture");
      expect(parsed.lines[0].threads[0]).not.toHaveProperty("discontinued");
      expect(parsed.lines[0].threads[0]).not.toHaveProperty("substituteNote");
    });

    it("are accepted together", () => {
      const parsed = catalogueFixtureSchema.parse(
        threadFixture([{ ...goldThread, discontinued: true, substituteNote: "Usual swap: 3813" }]),
      );
      if (parsed.supplyType !== "THREAD") throw new Error("expected a thread fixture");
      expect(parsed.lines[0].threads[0]).toMatchObject({
        discontinued: true,
        substituteNote: "Usual swap: 3813",
      });
    });

    it("refuse a mark that is not true or false", () => {
      const result = catalogueFixtureSchema.safeParse(
        threadFixture([{ ...goldThread, discontinued: "yes" }]),
      );
      expect(result.success).toBe(false);
    });

    it("refuse a blank substitute note", () => {
      const result = catalogueFixtureSchema.safeParse(
        threadFixture([{ ...goldThread, discontinued: true, substituteNote: "  " }]),
      );
      expect(result.success).toBe(false);
    });
  });
});
