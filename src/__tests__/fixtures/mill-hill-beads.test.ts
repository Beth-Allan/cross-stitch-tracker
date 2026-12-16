import { describe, expect, it } from "vitest";
import millHillFixture from "../../../prisma/fixtures/mill-hill-beads.json";
import { catalogueFixtureSchema } from "../../../prisma/catalogues/fixture-schema";

type FixtureBead = {
  productCode: string;
  colorName: string;
  hexColor: string | null;
  colorFamily: string | null;
  line?: string;
  discontinued?: boolean;
  substituteNote?: string;
};

/** BEAD-001's twelve types, and BEAD-003's thirteenth, as the app names them. */
const LINES = [
  "Glass Seed",
  "Antique Seed",
  "Crayon Seed",
  "Frosted Seed",
  "Petite Seed",
  "Pebble",
  "Size 6",
  "Size 8",
  "Small Bugle",
  "Medium Bugle",
  "Large Bugle",
  "Magnifica",
  "Glow in the Dark",
];

/** On the 2010 sheet and gone from the 2026 one, so marked discontinued (D-107, C-2b); read off the 2010 sheet. */
const OFF_THE_2026_SHEET: [string, string, string][] = [
  ["02037", "Sheer Cinnamon", "Glass Seed"],
  ["02043", "Mt. Pomegranate", "Glass Seed"],
  ["02044", "Allspice", "Glass Seed"],
  ["02057", "Crystal Sea", "Glass Seed"],
  ["02075", "Grenadine", "Glass Seed"],
  ["02083", "Opaque Lt. Mauve", "Glass Seed"],
  ["02086", "Purple Electra", "Glass Seed"],
  ["02093", "Opaque Autumn", "Glass Seed"],
  ["02094", "Opaque Moss", "Glass Seed"],
  ["03040", "Flat Black", "Antique Seed"],
  ["03052", "Desert Peach", "Antique Seed"],
  ["03060", "Sage Blue", "Antique Seed"],
  ["03063", "Blue Twilight", "Antique Seed"],
  ["10056", "Misty Pink", "Magnifica"],
  ["10115", "Purple", "Magnifica"],
  ["62035", "Fr. Peppermint", "Frosted Seed"],
  ["72003", "Peach Creme", "Small Bugle"],
  ["72005", "Dusty Rose", "Small Bugle"],
  ["72006", "Ice Blue", "Small Bugle"],
  ["72008", "Sea Breeze", "Small Bugle"],
  ["72009", "Ice Lilac", "Small Bugle"],
  ["72035", "Peppermint", "Small Bugle"],
];

const beads: FixtureBead[] = millHillFixture.beads;
const bead = (code: string) => beads.find((b) => b.productCode === code);

describe("Mill Hill bead catalogue", () => {
  it("names its brand and its supply type", () => {
    expect(millHillFixture.brand).toBe("Mill Hill");
    expect(millHillFixture.supplyType).toBe("BEAD");
  });

  it("passes the catalogue loader's own schema", () => {
    expect(catalogueFixtureSchema.safeParse(millHillFixture).success).toBe(true);
  });

  it("holds at least the 518 beads of the 2026 sheet and the 22 of the 2010 sheet it dropped", () => {
    expect(beads.length).toBeGreaterThanOrEqual(540);
  });

  it("holds no code twice anywhere in the file", () => {
    const codes = beads.map((b) => b.productCode);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it("keeps every code as five printed digits, leading zeros included", () => {
    for (const b of beads) expect(b.productCode, b.colorName).toMatch(/^\d{5}$/);
    expect(bead("00020")?.colorName).toBe("Royal Blue");
  });

  it("holds no economy-pack (2xxxx) or 7-gram Magnifica (11xxx) number, each the same bead as another (BEAD-002)", () => {
    expect(beads.filter((b) => /^(2|11)/.test(b.productCode))).toEqual([]);
  });

  it("files every bead under one of the sheet's thirteen headings, in that order, codes ascending within each", () => {
    for (const b of beads) expect(LINES, b.productCode).toContain(b.line);
    const order = beads.map((b) => [LINES.indexOf(b.line!), b.productCode] as const);
    const sorted = [...order].sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1]));
    expect(order).toEqual(sorted);
    expect(new Set(beads.map((b) => b.line))).toEqual(new Set(LINES));
  });

  it("gives every bead a name with the sheet's marks dropped, and no invented colour value or family (D-42 ③)", () => {
    for (const b of beads) {
      expect(b.colorName.trim(), b.productCode).not.toBe("");
      expect(b.colorName, b.productCode).not.toMatch(/[•*~×≈»+]/);
      expect(b.hexColor, b.productCode).toBeNull();
      expect(b.colorFamily, b.productCode).toBeNull();
    }
  });

  describe("one spot entry per line, read off the sheet", () => {
    it.each([
      ["00020", "Royal Blue", "Glass Seed"],
      ["03002", "Midnight", "Antique Seed"],
      ["02058", "Crayon White", "Crayon Seed"],
      ["60020", "Fr. Royal Blue", "Frosted Seed"],
      ["40020", "Royal Blue", "Petite Seed"],
      ["05002", "Yellow Creme", "Pebble"],
      ["16002", "Midnight", "Size 6"],
      ["18002", "Midnight", "Size 8"],
      ["70020", "Royal Blue", "Small Bugle"],
      ["80020", "Royal Blue", "Medium Bugle"],
      ["90020", "Royal Blue", "Large Bugle"],
      ["10001", "Ice", "Magnifica"],
      ["02721", "Yellow Glow", "Glow in the Dark"],
    ])("%s %s in %s", (code, name, line) => {
      expect(bead(code)).toMatchObject({ colorName: name, line });
    });
  });

  it("keeps the sheet's abbreviations as printed, never expanded", () => {
    expect(bead("02054")?.colorName).toBe("Bril. Shamrock");
    expect(bead("18046")?.colorName).toBe("Mt. Cadet Blue");
    expect(bead("10066")?.colorName).toBe("Opal Sm. Topaz");
    expect(bead("18823")?.colorName).toBe("Fr. Opal Sm. Topaz");
  });

  it("takes the 2026 sheet's name where the two sheets differ", () => {
    expect(bead("03013")?.colorName).toBe("Stormy Blue Heath.");
    expect(bead("10048")?.colorName).toBe("Opal. Tea Rose");
  });

  it("holds the six Glow in the Dark beads the 2026 sheet adds (BEAD-003)", () => {
    expect(beads.filter((b) => b.line === "Glow in the Dark").map((b) => b.productCode)).toEqual([
      "02700",
      "02721",
      "02722",
      "02723",
      "02724",
      "02799",
    ]);
  });

  it.each(OFF_THE_2026_SHEET)(
    "keeps %s %s (%s), which the 2026 sheet dropped",
    (code, name, line) => {
      expect(bead(code)).toMatchObject({ colorName: name, line });
    },
  );

  it("marks exactly the 22 off the 2026 sheet discontinued, with no substitute note, since Mill Hill names none (D-107)", () => {
    const marked = beads.filter((b) => b.discontinued).map((b) => b.productCode);
    expect(marked.sort()).toEqual(OFF_THE_2026_SHEET.map(([code]) => code).sort());
    for (const b of beads) expect(b, b.productCode).not.toHaveProperty("substituteNote");
    for (const b of beads.filter((b) => !b.discontinued)) {
      expect(b, b.productCode).not.toHaveProperty("discontinued");
    }
  });

  it("holds six beads named Royal Blue, told apart only by their line, beside Cr. and Fr. Royal Blue", () => {
    const royalBlue = beads.filter((b) => b.colorName.endsWith("Royal Blue"));
    expect(royalBlue.map((b) => [b.productCode, b.colorName, b.line])).toEqual([
      ["00020", "Royal Blue", "Glass Seed"],
      ["02065", "Cr. Royal Blue", "Crayon Seed"],
      ["60020", "Fr. Royal Blue", "Frosted Seed"],
      ["40020", "Royal Blue", "Petite Seed"],
      ["70020", "Royal Blue", "Small Bugle"],
      ["80020", "Royal Blue", "Medium Bugle"],
      ["90020", "Royal Blue", "Large Bugle"],
      ["10055", "Royal Blue", "Magnifica"],
    ]);
  });
});
