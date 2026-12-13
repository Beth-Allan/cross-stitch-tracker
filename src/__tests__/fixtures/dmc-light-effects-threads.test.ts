import { describe, expect, it } from "vitest";
import lightEffectsFixture from "../../../prisma/fixtures/dmc-light-effects-threads.json";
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

const threads: FixtureThread[] = lightEffectsFixture.lines.flatMap((line) => line.threads);
const byCode = (code: string) => threads.find((t) => t.colorCode === code);

/** DMC's "Numerical listing of available colors" (2016), names as it prints them. */
const DMC_LIST: [code: string, name: string][] = [
  ["E168", "Silver"],
  ["E301", "Copper"],
  ["E317", "Titanium"],
  ["E677", "White Gold"],
  ["E3821", "Light Gold"],
  ["E3852", "Dark Gold"],
  ["E130", "Gemstones"],
  ["E135", "Golden Dawn"],
  ["E155", "Amethyst"],
  ["E316", "Pink Amethyst"],
  ["E321", "Red Ruby"],
  ["E334", "Blue Topaz"],
  ["E699", "Green Emerald"],
  ["E703", "Light Green Emerald"],
  ["E718", "Pink Garnet"],
  ["E815", "Dark Red Ruby"],
  ["E825", "Blue Sapphire"],
  ["E3837", "Purple Ruby"],
  ["E3843", "Light Blue Sapphire"],
  ["E3849", "Aquamarine Blue"],
  ["E310", "Ebony"],
  ["E415", "Pewter"],
  ["E436", "Golden Oak"],
  ["E898", "Dark Oak"],
  ["E3685", "Rosewood"],
  ["E211", "Lilac"],
  ["E746", "Cream"],
  ["E747", "Baby Blue"],
  ["E818", "Soft Pink"],
  ["E966", "Lime"],
  ["E967", "Soft Peach"],
  ["E3747", "Sky Blue"],
  ["E5200", "White"],
  ["E980", "Neon Yellow"],
  ["E990", "Neon Green"],
  ["E940", "Glow-in-the-Dark"],
];

/** DMC's live Tropical Glow pack, and the four of its archived Fluorescent pack DMC's list omits. */
const PACK_ONLY: [code: string, name: string][] = [
  ["E985", "Lemon Zest"],
  ["E987", "Key Lime Splash"],
  ["E995", "Melon Blast"],
  ["E1024", "Tangerine Zing"],
  ["E1026", "Blueberry Blast"],
  ["E1055", "Raspberry Rush"],
  ["E1010", "Tropical Pink"],
  ["E1020", "Bright Orange"],
  ["E1040", "Electric Blue"],
  ["E1050", "Luminous Lavender"],
];

/**
 * The older blends, named as DMC's archived Blended Favorites and Classical Blends pack pages
 * print them; each note is Sirithre's suggestion as her page prints it (D-104 ⑥).
 */
const OLDER_BLENDS: [code: string, name: string, note: string][] = [
  ["E131", "Holiday Sparkle", "Sirithre suggests Kreinik 3250 Aventurine"],
  ["E133", "Midnight Madness", "Sirithre: no good match"],
  ["E136", "Emerald Isle", "Sirithre suggests Kreinik 5982 Forest Green"],
  [
    "E138",
    "Caribbean Ripples",
    "Sirithre suggests Kreinik 044 (lighter) or Kreinik 3506 Blue Samba (but no variegation)",
  ],
  ["E140", "Carnivale Fun", "Sirithre suggests Kreinik 033L Royal Blast (but no variegation)"],
  ["E141", "All That Jazz", "Sirithre suggests Kreinik 024L Fiery Fuchsia (but no variegation)"],
  [
    "E144",
    "Majestic Metals",
    "Sirithre suggests Kreinik 002L Chromo Gold or Kreinik 3250 Adventurine",
  ],
  [
    "E146",
    "Tropical Delight",
    "Sirithre suggests Kreinik 002L Chromo Gold or Kreinik 3250 Adventurine",
  ],
  [
    "E148",
    "Purple Essence",
    "Sirithre suggests Kreinik 1223 Passion Plum (no variegated flecks though)",
  ],
  [
    "E150",
    "Deep Water Blue",
    "Sirithre suggests Kreinik 044 (which is more teal) or Kreinik 3506 (but no no variegation)",
  ],
  ["E152", "Pink Shimmer", "Sirithre suggests Kreinik 007L Power Pink"],
  [
    "E154",
    "Opalescent Rays",
    "Sirithre suggests Kreinik 9294 Periwinkle (but no gold, and much lighter)",
  ],
];

/** The old metallic numbers all three stitchers' lists give, names Lord Libidan's (D-104 ③). */
const OLD_NUMBERS: [code: string, name: string, now: string][] = [
  ["5269", "Green Emerald", "E699"],
  ["5270", "Dark Red Ruby", "E815"],
  ["5272", "Bright White", "E5200"],
  ["5279", "Copper", "E301"],
  ["5282", "Light Gold", "E3821"],
  ["5283", "Silver", "E168"],
  ["5284", "Dark Gold", "E3852"],
  ["5287", "Titanium", "E317"],
  ["5288", "Pink Amethyst", "E316"],
  ["5289", "Purple Ruby", "E3837"],
  ["5290", "Light Blue Sapphire", "E3843"],
];

describe("DMC Light Effects catalogue", () => {
  it("names DMC, threads and the one line, Light Effects", () => {
    expect(lightEffectsFixture.brand).toBe("DMC");
    expect(lightEffectsFixture.supplyType).toBe("THREAD");
    expect(lightEffectsFixture.lines.map((line) => line.line)).toEqual(["Light Effects"]);
  });

  it("passes the catalogue loader's own schema", () => {
    expect(catalogueFixtureSchema.safeParse(lightEffectsFixture).success).toBe(true);
  });

  it("holds 69 colours, no code twice", () => {
    expect(threads).toHaveLength(69);
    const codes = threads.map((t) => t.colorCode);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it("gives no colour an invented colour value or family (D-42 ③)", () => {
    for (const thread of threads) {
      expect(thread.hexColor, thread.colorCode).toBeNull();
      expect(thread.colorFamily, thread.colorCode).toBeNull();
    }
  });

  it("holds DMC's 36 listed colours, unmarked, E940 named as DMC's list prints it", () => {
    for (const [colorCode, colorName] of DMC_LIST) {
      expect(byCode(colorCode)).toEqual({
        colorCode,
        colorName,
        hexColor: null,
        colorFamily: null,
      });
    }
  });

  it("holds the ten colours sold only in packs, unmarked, E1020 and E1050 with their E", () => {
    for (const [colorCode, colorName] of PACK_ONLY) {
      expect(byCode(colorCode)).toEqual({
        colorCode,
        colorName,
        hexColor: null,
        colorFamily: null,
      });
    }
    expect(byCode("1020")).toBeUndefined();
    expect(byCode("1050")).toBeUndefined();
  });

  it("marks the twelve older blends, each with Sirithre's suggestion as her page prints it", () => {
    for (const [colorCode, colorName, substituteNote] of OLDER_BLENDS) {
      expect(byCode(colorCode)).toEqual({
        colorCode,
        colorName,
        hexColor: null,
        colorFamily: null,
        discontinued: true,
        substituteNote,
      });
    }
  });

  it("marks the eleven old numbers, each with the E-number it is sold as now", () => {
    for (const [colorCode, colorName, now] of OLD_NUMBERS) {
      expect(byCode(colorCode)).toEqual({
        colorCode,
        colorName,
        hexColor: null,
        colorFamily: null,
        discontinued: true,
        substituteNote: `Now sold as ${now}`,
      });
    }
  });

  it("marks exactly 23 colours, every one with a note", () => {
    const marked = threads.filter((t) => t.discontinued);
    expect(marked).toHaveLength(23);
    for (const thread of marked) expect(thread.substituteNote, thread.colorCode).toBeTruthy();
    expect(threads.filter((t) => !t.discontinued && t.substituteNote)).toEqual([]);
  });

  it("names, in every old number's note, an unmarked colour of this file", () => {
    const notes = threads.flatMap((t) =>
      t.substituteNote?.startsWith("Now sold as ") ? [t.substituteNote] : [],
    );
    expect(notes).toHaveLength(11);
    for (const note of notes) {
      const now = byCode(note.replace("Now sold as ", ""));
      expect(now, note).toBeDefined();
      expect(now?.discontinued, note).toBeUndefined();
    }
  });

  it("names, in every Sirithre note, only colours in Kreinik's catalogue", () => {
    const kreinikCodes = new Set(
      kreinikFixture.lines.flatMap((line) => line.threads.map((t) => t.colorCode)),
    );
    const named = threads.flatMap((t) =>
      [...(t.substituteNote ?? "").matchAll(/Kreinik (\S+)/g)].map((m) => m[1]),
    );
    expect(new Set(named)).toEqual(
      new Set(["3250", "5982", "044", "3506", "033L", "024L", "002L", "1223", "007L", "9294"]),
    );
    for (const code of named) expect(kreinikCodes, code).toContain(code);
  });

  it("leaves out the numbers only one stitchers' list names", () => {
    for (const code of ["5291", "E3825", "E170", "E305", "E3868", "E3870"]) {
      expect(byCode(code), code).toBeUndefined();
    }
  });
});
