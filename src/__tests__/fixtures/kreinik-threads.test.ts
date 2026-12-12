import { describe, expect, it } from "vitest";
import kreinikFixture from "../../../prisma/fixtures/kreinik-threads.json";
import { catalogueFixtureSchema } from "../../../prisma/catalogues/fixture-schema";

type FixtureThread = {
  colorCode: string;
  colorName: string;
  hexColor: string | null;
  colorFamily: string | null;
  discontinued?: boolean;
  substituteNote?: string;
};

const SIZED_LINES = ["Blending Filament", "Very Fine #4 Braid", "Fine #8 Braid"];
const SIZE_NOT_LISTED = "Size not listed";

const lines: { line: string; threads: FixtureThread[] }[] = kreinikFixture.lines;
const threadsIn = (line: string) => lines.find((l) => l.line === line)?.threads ?? [];
const allThreads = lines.flatMap((l) => l.threads);

/** The lines a code appears in, in the fixture's order. */
const linesOf = (code: string) =>
  lines.filter((l) => l.threads.some((t) => t.colorCode === code)).map((l) => l.line);

/** Every row of a code across the fixture; one row per line it is in. */
const rowsOf = (code: string) => allThreads.filter((t) => t.colorCode === code);

const GONE_SINCE_2022 =
  "No longer on Kreinik's chart (gone since 2022); Kreinik names no substitute";
const TEMPORARILY = "Temporarily discontinued (Kreinik, May 2026). Kreinik hopes to bring it back.";

describe("Kreinik thread catalogue", () => {
  it("names its brand, its supply type and the four lines, as THR-012 and C-1 spell them", () => {
    expect(kreinikFixture.brand).toBe("Kreinik");
    expect(kreinikFixture.supplyType).toBe("THREAD");
    expect(lines.map((l) => l.line)).toEqual([...SIZED_LINES, SIZE_NOT_LISTED]);
  });

  it("passes the catalogue loader's own schema", () => {
    expect(catalogueFixtureSchema.safeParse(kreinikFixture).success).toBe(true);
  });

  it("gives every colour a code and a name, and no invented colour value or family (D-42 ③)", () => {
    for (const thread of allThreads) {
      expect(thread.colorCode, JSON.stringify(thread)).toMatch(/^\d{3,4}[A-Z]{0,2}$/);
      expect(thread.colorName.trim(), thread.colorCode).not.toBe("");
      expect(thread.hexColor, thread.colorCode).toBeNull();
      expect(thread.colorFamily, thread.colorCode).toBeNull();
    }
  });

  it("holds no code twice within a line", () => {
    for (const { line, threads } of lines) {
      const codes = threads.map((t) => t.colorCode);
      expect(new Set(codes).size, line).toBe(codes.length);
    }
  });

  it("allows one code in several lines, with the same name in each (THR-014)", () => {
    expect(linesOf("002")).toEqual(SIZED_LINES);
    for (const code of new Set(allThreads.map((t) => t.colorCode))) {
      expect(new Set(rowsOf(code).map((t) => t.colorName)).size, code).toBe(1);
    }
  });

  it("holds at least the colours the chart sizes in each line", () => {
    expect(threadsIn("Blending Filament").length).toBeGreaterThanOrEqual(100);
    expect(threadsIn("Very Fine #4 Braid").length).toBeGreaterThanOrEqual(200);
    expect(threadsIn("Fine #8 Braid").length).toBeGreaterThanOrEqual(200);
  });

  it("holds exactly 32 colours under Size not listed, each discontinued", () => {
    const unsized = threadsIn(SIZE_NOT_LISTED);
    expect(unsized).toHaveLength(32);
    for (const thread of unsized) expect(thread.discontinued, thread.colorCode).toBe(true);
  });

  it("holds no cord: no code ends in C", () => {
    expect(allThreads.filter((t) => t.colorCode.endsWith("C"))).toEqual([]);
  });

  describe("spot entries read off the chart", () => {
    it("001 Silver in all three lines (the matrix stars all nine sizes)", () => {
      expect(linesOf("001")).toEqual(SIZED_LINES);
      expect(rowsOf("001")[0].colorName).toBe("Silver");
    });

    it("556 Fly By Night in #4 and #8 only (starred #4, #8, #12, #16)", () => {
      expect(linesOf("556")).toEqual(["Very Fine #4 Braid", "Fine #8 Braid"]);
      expect(rowsOf("556")[0].colorName).toBe("Fly By Night");
    });

    it("5765 in #4 and #8 only (starred #4, #8, #12, #16)", () => {
      expect(linesOf("5765")).toEqual(["Very Fine #4 Braid", "Fine #8 Braid"]);
    });

    it("002HL Gold Hi Lustre in all three lines", () => {
      expect(linesOf("002HL")).toEqual(SIZED_LINES);
      expect(rowsOf("002HL")[0].colorName).toBe("Gold Hi Lustre");
    });

    it("001L Solar Silver in all three lines", () => {
      expect(linesOf("001L")).toEqual(SIZED_LINES);
      expect(rowsOf("001L")[0].colorName).toBe("Solar Silver");
    });

    it("001J Silver in #4 and #8, which the Japan matrix stars (it has no BF column)", () => {
      expect(linesOf("001J")).toEqual(["Very Fine #4 Braid", "Fine #8 Braid"]);
      expect(rowsOf("001J")[0].colorName).toBe("Silver");
    });

    it("a Japan colour starred only in Japan sizes is not loaded (003J)", () => {
      expect(linesOf("003J")).toEqual([]);
    });
  });

  describe("discontinued colours (D-51)", () => {
    it("026L, 027L and 029L in the three lines an archived chart stars, not under Size not listed", () => {
      for (const code of ["026L", "027L", "029L"]) {
        expect(linesOf(code), code).toEqual(SIZED_LINES);
        for (const row of rowsOf(code)) expect(row.discontinued, code).toBe(true);
      }
      expect(rowsOf("026L")[0]).toMatchObject({
        colorName: "Punchy Purple",
        substituteNote: "Kreinik suggests 026 Amethyst",
      });
    });

    it("033L and 042L in the three lines, marked as gone from the chart with no substitute", () => {
      for (const code of ["033L", "042L"]) {
        expect(linesOf(code), code).toEqual(SIZED_LINES);
        for (const row of rowsOf(code)) {
          expect(row).toMatchObject({ discontinued: true, substituteNote: GONE_SINCE_2022 });
        }
      }
    });

    it("9132 Lemon Grass in Blending Filament and Fine #8 Braid only, marked, with no note", () => {
      expect(linesOf("9132")).toEqual(["Blending Filament", "Fine #8 Braid"]);
      for (const row of rowsOf("9132")) {
        expect(row.colorName).toBe("Lemon Grass");
        expect(row.discontinued).toBe(true);
        expect(row).not.toHaveProperty("substituteNote");
      }
    });

    it("3540 Bolero Black once, under Size not listed, with Kreinik's substitute", () => {
      expect(linesOf("3540")).toEqual([SIZE_NOT_LISTED]);
      expect(rowsOf("3540")[0]).toMatchObject({
        colorName: "Bolero Black",
        discontinued: true,
        substituteNote: "Kreinik suggests 005 Black",
      });
    });

    it("664 Magenta Blue with Kreinik's no-close-match", () => {
      expect(rowsOf("664")).toEqual([
        {
          colorCode: "664",
          colorName: "Magenta Blue",
          hexColor: null,
          colorFamily: null,
          discontinued: true,
          substituteNote: "Kreinik: no close match",
        },
      ]);
    });

    it("9300 Orchid with its bracket whole", () => {
      expect(rowsOf("9300")[0].substituteNote).toBe(
        "Kreinik: no close match (closest pastel is slightly darker 093 Star Mauve)",
      );
    });

    it("052F stays in the lines the matrix stars, marked as temporary", () => {
      expect(linesOf("052F")).toEqual(SIZED_LINES);
      for (const row of rowsOf("052F")) {
        expect(row).toMatchObject({ discontinued: true, substituteNote: TEMPORARILY });
      }
    });

    it("marks only the colours D-51 names: the 36, 033L and 042L, and 051F–055F", () => {
      const marked = new Set(allThreads.filter((t) => t.discontinued).map((t) => t.colorCode));
      expect([...marked].sort()).toEqual(
        [
          ...["026L", "027L", "029L", "9132"],
          ...["031L", "034", "041", "042", "043", "056F", "057F", "070", "195", "235", "271"],
          ...["393", "664", "2094HL", "3240", "3508", "3509", "3540", "4001", "4002", "4003"],
          ...["4004", "4005", "4006", "4639", "5002", "5004", "5007", "5008", "5525", "5530"],
          "9300",
          ...["033L", "042L"],
          ...["051F", "052F", "053F", "054F", "055F"],
        ].sort(),
      );
    });
  });
});
