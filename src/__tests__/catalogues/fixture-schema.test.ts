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
      ...threadFixture([goldThread]),
      supplyType: "FABRIC",
    });
    expect(result.error?.issues.map((issue) => issue.path)).toEqual([["supplyType"]]);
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

  describe("codes the loader would match as one (D-85)", () => {
    it("refuses two codes in one line that differ only in case, like Blanc and BLANC", () => {
      const blanc = { ...goldThread, colorCode: "Blanc" };
      const result = catalogueFixtureSchema.safeParse(
        threadFixture([blanc, { ...blanc, colorCode: "BLANC" }]),
      );
      expect(result.success).toBe(false);
    });

    it("refuses two codes in one line that differ only in an inner space, like 002HL and 002 HL", () => {
      const result = catalogueFixtureSchema.safeParse(
        threadFixture([
          { ...goldThread, colorCode: "002HL" },
          { ...goldThread, colorCode: "002 HL" },
        ]),
      );
      expect(result.success).toBe(false);
    });

    it("allows codes that differ only in leading zeros, like Kreinik's 001 and 1", () => {
      const result = catalogueFixtureSchema.safeParse(
        threadFixture([
          { ...goldThread, colorCode: "001" },
          { ...goldThread, colorCode: "1" },
        ]),
      );
      expect(result.success).toBe(true);
    });

    it("refuses two beads whose codes differ only in case", () => {
      const bead = { productCode: "02001a", colorName: "Cream", hexColor: null, colorFamily: null };
      const result = catalogueFixtureSchema.safeParse({
        brand: "Mill Hill",
        supplyType: "BEAD",
        beads: [bead, { ...bead, productCode: "02001A" }],
      });
      expect(result.success).toBe(false);
    });
  });

  describe("a corrected code's formerCodes", () => {
    it("are accepted on a thread and a bead", () => {
      const threads = catalogueFixtureSchema.safeParse(
        threadFixture([{ ...goldThread, formerCodes: ["020"] }]),
      );
      const beads = catalogueFixtureSchema.safeParse({
        brand: "Mill Hill",
        supplyType: "BEAD",
        beads: [
          {
            productCode: "00123",
            colorName: "Cream",
            hexColor: null,
            colorFamily: null,
            formerCodes: ["00132"],
          },
        ],
      });
      expect(threads.success).toBe(true);
      expect(beads.success).toBe(true);
    });

    it("refuse a former code that is still a code in the same line", () => {
      const result = catalogueFixtureSchema.safeParse(
        threadFixture([
          { ...goldThread, colorCode: "001" },
          { ...goldThread, formerCodes: ["001"] },
        ]),
      );
      expect(result.success).toBe(false);
    });

    it("refuse one former code claimed by two colours", () => {
      const result = catalogueFixtureSchema.safeParse(
        threadFixture([
          { ...goldThread, colorCode: "001", formerCodes: ["020"] },
          { ...goldThread, formerCodes: ["020"] },
        ]),
      );
      expect(result.success).toBe(false);
    });

    it("refuse a former code that matches the colour's own code", () => {
      const result = catalogueFixtureSchema.safeParse(
        threadFixture([{ ...goldThread, formerCodes: ["002"] }]),
      );
      expect(result.success).toBe(false);
    });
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

    describe("on a bead (D-107, C-2b)", () => {
      const allspice = {
        productCode: "02044",
        colorName: "Allspice",
        hexColor: null,
        colorFamily: null,
      };
      const beadFixture = (bead: object) => ({
        brand: "Mill Hill",
        supplyType: "BEAD",
        beads: [bead],
      });

      it("are optional", () => {
        const parsed = catalogueFixtureSchema.parse(beadFixture(allspice));
        if (parsed.supplyType !== "BEAD") throw new Error("expected a bead fixture");
        expect(parsed.beads[0]).not.toHaveProperty("discontinued");
        expect(parsed.beads[0]).not.toHaveProperty("substituteNote");
      });

      it("are accepted together, or the mark alone", () => {
        const both = catalogueFixtureSchema.parse(
          beadFixture({ ...allspice, discontinued: true, substituteNote: "Try 02038" }),
        );
        const markOnly = catalogueFixtureSchema.parse(
          beadFixture({ ...allspice, discontinued: true }),
        );
        if (both.supplyType !== "BEAD" || markOnly.supplyType !== "BEAD") {
          throw new Error("expected bead fixtures");
        }
        expect(both.beads[0]).toMatchObject({ discontinued: true, substituteNote: "Try 02038" });
        expect(markOnly.beads[0]).toMatchObject({ discontinued: true });
      });

      it("refuse a mark that is not true or false", () => {
        const result = catalogueFixtureSchema.safeParse(
          beadFixture({ ...allspice, discontinued: "yes" }),
        );
        expect(result.success).toBe(false);
      });

      it("refuse a blank substitute note", () => {
        const result = catalogueFixtureSchema.safeParse(
          beadFixture({ ...allspice, discontinued: true, substituteNote: "  " }),
        );
        expect(result.success).toBe(false);
      });
    });
  });
});
