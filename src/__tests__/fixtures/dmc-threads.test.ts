import { describe, expect, it } from "vitest";
import dmcFixture from "../../../prisma/fixtures/dmc-threads.json";
import { catalogueFixtureSchema } from "../../../prisma/catalogues/fixture-schema";

const dmcThreads = dmcFixture.lines.flatMap((line) => line.threads);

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
