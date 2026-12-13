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

  it("marks nothing but the seven older colours and the sixteen of 2013", () => {
    expect(dmcThreads.filter((t) => "discontinued" in t && t.discontinued)).toHaveLength(23);
  });

  it("holds 511 colours in all", () => {
    expect(dmcThreads).toHaveLength(511);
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
