import { describe, expect, it } from "vitest";
import weeksFixture from "../../../prisma/fixtures/weeks-dye-works-threads.json";
import { catalogueFixtureSchema } from "../../../prisma/catalogues/fixture-schema";

type FixtureThread = {
  colorCode: string;
  colorName: string;
  hexColor: string | null;
  colorFamily: string | null;
};

const lines: { line: string; threads: FixtureThread[] }[] = weeksFixture.lines;
const threads = lines.flatMap((l) => l.threads);
const nameOf = (code: string) => threads.find((t) => t.colorCode === code)?.colorName;

describe("Weeks Dye Works thread catalogue", () => {
  it("names its brand, its supply type and the brand's one unnamed line", () => {
    expect(weeksFixture.brand).toBe("Weeks Dye Works");
    expect(weeksFixture.supplyType).toBe("THREAD");
    expect(lines.map((l) => l.line)).toEqual([""]);
  });

  it("passes the catalogue loader's own schema", () => {
    expect(catalogueFixtureSchema.safeParse(weeksFixture).success).toBe(true);
  });

  it("holds the 364 colours the maker's list shows", () => {
    expect(threads).toHaveLength(364);
  });

  it("gives every colour a number and a name, and no invented colour value or family (D-42 ③)", () => {
    for (const thread of threads) {
      expect(thread.colorCode, JSON.stringify(thread)).toMatch(/^\d{4}a?$/);
      expect(thread.colorName.trim(), thread.colorCode).not.toBe("");
      expect(thread.hexColor, thread.colorCode).toBeNull();
      expect(thread.colorFamily, thread.colorCode).toBeNull();
    }
  });

  it("holds no number twice", () => {
    expect(new Set(threads.map((t) => t.colorCode)).size).toBe(threads.length);
  });

  it("keeps the shop's own wording out of the names", () => {
    expect(threads.filter((t) => /new!|strand|floss|&#|–/i.test(t.colorName))).toEqual([]);
  });

  it("marks no colour discontinued, since the maker names none (D-51)", () => {
    expect(threads.filter((t) => "discontinued" in t || "substituteNote" in t)).toEqual([]);
  });

  it.each([
    ["1092", "Grits"],
    ["1098", "Queen Anne’s Lace"],
    ["1122", "Winter Wheat"],
    ["1122a", "Coquina"],
    ["1123", "Cornsilk"],
    ["1181", "Cape Cod"],
    ["6850", "Bluecoat Red"],
  ])("prints %s as the maker does: %s", (code, name) => {
    expect(nameOf(code)).toBe(name);
  });
});
