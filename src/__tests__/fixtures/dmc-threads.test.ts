import { describe, expect, it } from "vitest";
import dmcFixture from "../../../prisma/fixtures/dmc-threads.json";
import { catalogueFixtureSchema } from "../../../prisma/catalogues/fixture-schema";

const dmcThreads = dmcFixture.lines.flatMap((line) => line.threads);

/**
 * The colours DMC sold in 2013 as 3880–3895, as Beth approved them: names from the 2013 review,
 * except her own 3887 and Lord Libidan's two turquoises; swaps give the newer list's pick first.
 */
const SIXTEEN_OF_2013: [code: string, name: string, note: string][] = [
  ["3880", "Medium Very Dark Shell Pink", "Usual swap: 3722 or 223"],
  ["3881", "Pale Avocado Green", "Usual swap: 3364 or 164"],
  ["3882", "Medium Light Cocoa", "Usual swap: 801 or 839"],
  ["3883", "Medium Light Copper", "Usual swap: 722"],
  ["3884", "Medium Light Pewter", "Usual swap: 4 or 535"],
  ["3885", "Medium Very Dark Blue", "Usual swap: 312"],
  ["3886", "Very Dark Plum", "Usual swap: 35 or 3685"],
  ["3887", "Very Dark Lavender", "Usual swap: 3837 or 208"],
  ["3888", "Medium Dark Antique Violet", "Usual swap: 3041 or 3740"],
  ["3889", "Medium Light Lemon", "Usual swap: 445"],
  ["3890", "Light Bright Turquoise", "Usual swap: 3846 or 3766"],
  ["3891", "Dark Bright Turquoise", "Usual swap: 3844 or 995"],
  ["3892", "Medium Light Orange Spice", "Usual swap: 970 or 740"],
  ["3893", "Very Light Mocha Beige", "Usual swap: 543"],
  ["3894", "Very Light Parrot Green", "Usual swap: 907"],
  ["3895", "Medium Dark Beaver Gray", "Usual swap: 648 or 646"],
];

/** DMC's own variegated list, Art. 117 (2021), names as its breakdown list prints them. */
const DMC_VARIEGATED: [code: string, name: string][] = [
  ["48", "Variegated Baby Pink"],
  ["51", "Variegated Burnt Orange"],
  ["52", "Variegated Violet"],
  ["53", "Variegated Steel Gray"],
  ["67", "Variegated Baby Blue"],
  ["69", "Variegated Terra Cotta"],
  ["90", "Variegated Yellow"],
  ["92", "Variegated Avocado"],
  ["93", "Variegated Cornflower Blue"],
  ["94", "Variegated Khaki Green"],
  ["99", "Variegated Mauve"],
  ["105", "Variegated Tan/Brown"],
  ["106", "Variegated Coral"],
  ["107", "Variegated Carnation"],
  ["111", "Variegated Mustard"],
  ["115", "Variegated Garnet"],
  ["121", "Variegated Delft Blue"],
  ["125", "Variegated Seafoam Green"],
];

/**
 * Variegated colours on at least two of the three stitchers' lists and not on DMC's: Sirithre's
 * names with "Variegated" first, 127 without her "(Limited Edition)" (D-104).
 */
const OLDER_VARIEGATED: [code: string, name: string][] = [
  ["57", "Variegated Red"],
  ["61", "Variegated Topaz"],
  ["62", "Variegated Dusty Rose"],
  ["75", "Variegated Cranberry"],
  ["91", "Variegated Turquoise"],
  ["95", "Variegated Purple"],
  ["101", "Variegated Spring Green"],
  ["102", "Variegated Dark Violet"],
  ["103", "Variegated Royal Blue"],
  ["104", "Variegated Lemon"],
  ["108", "Variegated Yellow Orange"],
  ["112", "Variegated Salmon"],
  ["113", "Variegated Wedgewood Blue"],
  ["114", "Variegated Lime Green"],
  ["116", "Variegated Cyclamen Pink"],
  ["122", "Variegated Olive Green"],
  ["123", "Variegated Teal"],
  ["124", "Variegated Periwinkle"],
  ["126", "Variegated Lavender"],
  ["127", "Variegated Dark Blue"],
];

/**
 * DMC's Color Variations list, Art. 417F (2021), except the five names DMC's live pack pages
 * print instead: 4066, 4211, 4237, 4250 and 4255 (D-104).
 */
const COLOR_VARIATIONS: [code: string, name: string][] = [
  ["4000", "Espresso"],
  ["4010", "Winter Sky"],
  ["4015", "Stormy Skies"],
  ["4017", "Polar Ice"],
  ["4020", "Tropical Waters"],
  ["4022", "Mediterranean Sea"],
  ["4025", "Caribbean Bay"],
  ["4030", "Monet's Garden"],
  ["4040", "Water Lilies"],
  ["4042", "Very Merry"],
  ["4045", "Evergreen Forest"],
  ["4047", "Emerald Isle"],
  ["4050", "Roaming Pastures"],
  ["4060", "Weeping Willow"],
  ["4065", "Morning Meadow"],
  ["4066", "Amazon Moss"],
  ["4068", "Camouflage"],
  ["4069", "Margarita"],
  ["4070", "Autumn Leaves"],
  ["4072", "Toasted Almond"],
  ["4073", "Buttercup"],
  ["4075", "Wheat Fields"],
  ["4077", "Morning Sunshine"],
  ["4080", "Daffodil Fields"],
  ["4090", "Golden Oasis"],
  ["4095", "Cupcake"],
  ["4100", "Summer Breeze"],
  ["4110", "Sunrise"],
  ["4120", "Tropical Sunset"],
  ["4122", "Fall Harvest"],
  ["4124", "Bonfire"],
  ["4126", "Desert Canyon"],
  ["4128", "Gold Coast"],
  ["4129", "Peanut Brittle"],
  ["4130", "Chilean Sunset"],
  ["4135", "Terra Cotta"],
  ["4140", "Driftwood"],
  ["4145", "Sand Dune"],
  ["4150", "Desert Sand"],
  ["4160", "Glistening Pearl"],
  ["4170", "Whispering Wind"],
  ["4180", "Rose Petals"],
  ["4190", "Ocean Coral"],
  ["4200", "Wild Fire"],
  ["4205", "Caliente"],
  ["4210", "Radiant Ruby"],
  ["4211", "Azalea"],
  ["4212", "Mixed Berries"],
  ["4214", "Cotton Candy"],
  ["4215", "Northern Lights"],
  ["4220", "Lavender Fields"],
  ["4230", "Crystal Water"],
  ["4235", "Arctic Sea"],
  ["4237", "Laguna Blue"],
  ["4240", "Mid Summer Night"],
  ["4245", "Twilight"],
  ["4250", "Berry Parfait"],
  ["4255", "Orchid"],
  ["4260", "Enchanted"],
  ["4265", "Purple Pansy"],
];

describe("DMC thread catalog", () => {
  it("names its brand, its supply type and DMC's one line", () => {
    expect(dmcFixture.brand).toBe("DMC");
    expect(dmcFixture.supplyType).toBe("THREAD");
    expect(dmcFixture.lines.map((line) => line.line)).toEqual([""]);
  });

  it("passes the catalogue loader's own schema", () => {
    expect(catalogueFixtureSchema.safeParse(dmcFixture).success).toBe(true);
  });

  it("contains Blanc entry", () => {
    expect(dmcThreads.find((t) => t.colorCode === "Blanc")).toBeDefined();
  });

  it("contains threads 1-35", () => {
    for (let i = 1; i <= 35; i++) {
      expect(
        dmcThreads.find((t) => t.colorCode === String(i)),
        `Missing DMC ${i}`,
      ).toBeDefined();
    }
  });

  it("each entry has required fields", () => {
    for (const thread of dmcThreads) {
      expect(thread).toHaveProperty("colorCode");
      expect(thread).toHaveProperty("colorName");
      expect(thread).toHaveProperty("hexColor");
      expect(thread).toHaveProperty("colorFamily");
    }
  });

  it("has at least 495 entries", () => {
    expect(dmcThreads.length).toBeGreaterThanOrEqual(495);
  });

  it("no duplicate codes", () => {
    const codes = dmcThreads.map((t) => t.colorCode);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it("marks exactly the seven older discontinued colours, each with its usual swap", () => {
    const marked = dmcThreads
      .filter((t) => "discontinued" in t && t.discontinued)
      .filter((t) => !SIXTEEN_OF_2013.some(([code]) => code === t.colorCode))
      .filter((t) => !OLDER_VARIEGATED.some(([code]) => code === t.colorCode))
      .map((t) => [t.colorCode, "substituteNote" in t ? t.substituteNote : undefined]);
    expect(marked).toEqual([
      ["504", "Usual swap: 3813"],
      ["731", "Usual swap: 732"],
      ["776", "Usual swap: 3326"],
      ["781", "Usual swap: 782"],
      ["806", "Usual swap: 3760"],
      ["971", "Usual swap: 740"],
      ["3773", "Usual swap: 407"],
    ]);
  });

  it("holds the sixteen colours of 2013, 3880–3895, each marked with no swatch, no family and its usual swap", () => {
    for (const [colorCode, colorName, substituteNote] of SIXTEEN_OF_2013) {
      expect(dmcThreads.find((t) => t.colorCode === colorCode)).toEqual({
        colorCode,
        colorName,
        hexColor: null,
        colorFamily: null,
        discontinued: true,
        substituteNote,
      });
    }
  });

  it("holds DMC's eighteen variegated colours, unmarked, with no swatch and no family", () => {
    for (const [colorCode, colorName] of DMC_VARIEGATED) {
      expect(dmcThreads.find((t) => t.colorCode === colorCode)).toEqual({
        colorCode,
        colorName,
        hexColor: null,
        colorFamily: null,
      });
    }
  });

  it("holds the twenty older variegated colours, each marked with no note, no swatch and no family", () => {
    for (const [colorCode, colorName] of OLDER_VARIEGATED) {
      expect(dmcThreads.find((t) => t.colorCode === colorCode)).toEqual({
        colorCode,
        colorName,
        hexColor: null,
        colorFamily: null,
        discontinued: true,
      });
    }
  });

  it("holds DMC's sixty Color Variations colours, unmarked, with no swatch and no family", () => {
    for (const [colorCode, colorName] of COLOR_VARIATIONS) {
      expect(dmcThreads.find((t) => t.colorCode === colorCode)).toEqual({
        colorCode,
        colorName,
        hexColor: null,
        colorFamily: null,
      });
    }
  });

  it("leaves out variegated 49, which only one stitchers' list names", () => {
    expect(dmcThreads.find((t) => t.colorCode === "49")).toBeUndefined();
  });

  it("marks nothing but the seven older colours, the sixteen of 2013 and the twenty older variegated", () => {
    const marked = dmcThreads.filter((t) => "discontinued" in t && t.discontinued);
    expect(marked).toHaveLength(43);
    const olderVariegated = new Set(OLDER_VARIEGATED.map(([code]) => code));
    expect(marked.filter((t) => olderVariegated.has(t.colorCode))).toHaveLength(20);
  });

  it("holds 609 colours in all", () => {
    expect(dmcThreads).toHaveLength(609);
  });

  it("names, in every usual swap, only colours that are in the list", () => {
    const codes = new Set(dmcThreads.map((t) => t.colorCode));
    const notes = dmcThreads.flatMap((t) =>
      "substituteNote" in t && t.substituteNote ? [t.substituteNote] : [],
    );
    expect(notes).toHaveLength(23);
    for (const note of notes) {
      const swaps = note.replace(/^Usual swap: /, "").split(" or ");
      for (const swap of swaps) expect(codes, `${note} names ${swap}`).toContain(swap);
    }
  });

  it("leaves out 868, which DMC says never existed (Beth, 2026-12-12)", () => {
    expect(dmcThreads.find((t) => t.colorCode === "868")).toBeUndefined();
  });

  it("holds 967 Very Light Apricot with the swatch Beth gave, and no family (Beth, 2026-12-12)", () => {
    expect(dmcThreads.find((t) => t.colorCode === "967")).toEqual({
      colorCode: "967",
      colorName: "Very Light Apricot",
      hexColor: "#FFDED5",
      colorFamily: null,
    });
  });
});
