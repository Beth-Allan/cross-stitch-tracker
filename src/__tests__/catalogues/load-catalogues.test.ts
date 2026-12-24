import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMockPrisma, type MockPrisma } from "@/__tests__/mocks";
import {
  applyCatalogues,
  loadCatalogues,
  withinTimeLimit,
  type CatalogueDb,
  type CatalogueFile,
} from "../../../prisma/catalogues/load-catalogues";

type BrandRow = {
  id: string;
  name: string;
  supplyType: "THREAD" | "BEAD" | "SPECIALTY";
  threadLines: { id: string; name: string }[];
};

const dmc: BrandRow = {
  id: "brand-dmc",
  name: "DMC",
  supplyType: "THREAD",
  threadLines: [{ id: "line-dmc", name: "" }],
};

const kreinik: BrandRow = {
  id: "brand-kreinik",
  name: "Kreinik",
  supplyType: "THREAD",
  threadLines: [
    { id: "line-4", name: "Very Fine #4 Braid" },
    { id: "line-8", name: "Fine #8 Braid" },
    { id: "line-bf", name: "Blending Filament" },
  ],
};

const millHill: BrandRow = {
  id: "brand-mh",
  name: "Mill Hill",
  supplyType: "BEAD",
  threadLines: [],
};

function thread(colorCode: string, extra: Record<string, unknown> = {}) {
  return {
    colorCode,
    colorName: `Colour ${colorCode}`,
    hexColor: null,
    colorFamily: null,
    ...extra,
  };
}

function file(name: string, contents: unknown): CatalogueFile {
  return { name, text: JSON.stringify(contents) };
}

function dmcFile(threads = [thread("310"), thread("321")]) {
  return file("dmc-threads.json", {
    brand: "DMC",
    supplyType: "THREAD",
    lines: [{ line: "", threads }],
  });
}

function kreinikFile(lines: { line: string; threads: unknown[] }[]) {
  return file("kreinik-threads.json", { brand: "Kreinik", supplyType: "THREAD", lines });
}

let db: MockPrisma;
let logged: string[];
const log = (message: string) => logged.push(message);

/** Brands the mocked lookup returns, matched by name case aside, as the real query is. */
function brandsInDatabase(...brands: BrandRow[]) {
  db.supplyBrand.findMany.mockImplementation(
    async (args: { where: { name: { equals: string } } }) =>
      brands.filter((b) => b.name.toLowerCase() === args.where.name.equals.toLowerCase()),
  );
}

function run(...files: CatalogueFile[]) {
  return loadCatalogues(db as unknown as CatalogueDb, files, log);
}

beforeEach(() => {
  db = createMockPrisma();
  logged = [];
  db.thread.createMany.mockImplementation(async (args: { data: unknown[] }) => ({
    count: args.data.length,
  }));
  db.bead.createMany.mockImplementation(async (args: { data: unknown[] }) => ({
    count: args.data.length,
  }));
  db.thread.findMany.mockResolvedValue([]);
  db.bead.findMany.mockResolvedValue([]);
  db.thread.updateMany.mockResolvedValue({ count: 0 });
  db.bead.updateMany.mockResolvedValue({ count: 0 });
  brandsInDatabase(dmc, kreinik, millHill);
});

describe("loadCatalogues", () => {
  describe("adding rows", () => {
    it("inserts a fixture's rows under its brand and line, skipping any already present", async () => {
      await run(dmcFile());

      expect(db.thread.createMany).toHaveBeenCalledTimes(1);
      expect(db.thread.createMany).toHaveBeenCalledWith({
        data: [
          {
            brandId: "brand-dmc",
            lineId: "line-dmc",
            colorCode: "310",
            colorName: "Colour 310",
            hexColor: null,
            colorFamily: null,
            fromCatalogue: true,
          },
          {
            brandId: "brand-dmc",
            lineId: "line-dmc",
            colorCode: "321",
            colorName: "Colour 321",
            hexColor: null,
            colorFamily: null,
            fromCatalogue: true,
          },
        ],
        skipDuplicates: true,
      });
    });

    it("writes a row's discontinued mark and substitute note when the fixture carries them", async () => {
      await run(
        dmcFile([thread("504", { discontinued: true, substituteNote: "Usual swap: 3813" })]),
      );

      expect(db.thread.createMany.mock.calls[0][0].data[0]).toMatchObject({
        colorCode: "504",
        discontinued: true,
        substituteNote: "Usual swap: 3813",
      });
    });

    it("writes a bead's discontinued mark and substitute note when the fixture carries them", async () => {
      await run(
        file("mill-hill-beads.json", {
          brand: "Mill Hill",
          supplyType: "BEAD",
          beads: [
            {
              productCode: "02044",
              colorName: "Allspice",
              hexColor: null,
              colorFamily: null,
              discontinued: true,
              substituteNote: "Try 02038",
            },
          ],
        }),
      );

      expect(db.bead.createMany.mock.calls[0][0].data[0]).toMatchObject({
        productCode: "02044",
        discontinued: true,
        substituteNote: "Try 02038",
      });
    });

    it("logs how many rows it added and how many were already there", async () => {
      db.thread.createMany.mockResolvedValueOnce({ count: 1 });

      await run(dmcFile());

      expect(logged).toContain("[catalogue] DMC: 1 added, 1 already present");
    });

    it("adds nothing on a second run, because every row is already present", async () => {
      await run(dmcFile());
      const written: { colorCode: string; fromCatalogue: boolean }[] =
        db.thread.createMany.mock.calls[0][0].data;
      expect(written).toHaveLength(2);
      db.thread.findMany.mockResolvedValue(
        written.map(({ colorCode, fromCatalogue }) => ({
          id: `saved-${colorCode}`,
          colorCode,
          fromCatalogue,
        })),
      );
      db.thread.createMany.mockClear();
      logged = [];

      await run(dmcFile());

      expect(db.thread.createMany).not.toHaveBeenCalled();
      expect(db.thread.update).not.toHaveBeenCalled();
      expect(logged).toEqual(["[catalogue] DMC: 0 added, 2 already present"]);
    });

    it("writes each fixture in one transaction of its own", async () => {
      await run(dmcFile(), kreinikFile([{ line: "Fine #8 Braid", threads: [thread("002")] }]));

      expect(db.$transaction).toHaveBeenCalledTimes(2);
    });

    it("inserts a long list in chunks of 500 rows and adds up the counts", async () => {
      const threads = Array.from({ length: 1200 }, (_, i) => thread(String(i + 1)));

      await run(dmcFile(threads));

      const sizes = db.thread.createMany.mock.calls.map((call) => call[0].data.length);
      expect(sizes).toEqual([500, 500, 200]);
      expect(logged).toContain("[catalogue] DMC: 1200 added, 0 already present");
    });

    it("loads each line of a several-line fixture into its own line and logs each one", async () => {
      db.thread.createMany.mockResolvedValueOnce({ count: 2 }).mockResolvedValueOnce({ count: 0 });

      await run(
        kreinikFile([
          { line: "Very Fine #4 Braid", threads: [thread("001"), thread("002")] },
          { line: "Blending Filament", threads: [thread("002")] },
        ]),
      );

      const lineIds = db.thread.createMany.mock.calls.map((call) =>
        call[0].data.map((row: { lineId: string }) => row.lineId),
      );
      expect(lineIds).toEqual([["line-4", "line-4"], ["line-bf"]]);
      expect(logged).toEqual([
        '[catalogue] Kreinik · "Very Fine #4 Braid": 2 added, 0 already present',
        '[catalogue] Kreinik · "Blending Filament": 0 added, 1 already present',
        "[catalogue] Kreinik: 2 added, 1 already present",
      ]);
    });

    it("finds the brand whatever the case of its name in the fixture", async () => {
      await run(
        file("dmc.json", {
          brand: "dmc",
          supplyType: "THREAD",
          lines: [{ line: "", threads: [thread("310")] }],
        }),
      );

      expect(db.thread.createMany.mock.calls[0][0].data[0].brandId).toBe("brand-dmc");
    });

    it("inserts a bead fixture's rows with each bead's line", async () => {
      await run(
        file("mill-hill-beads.json", {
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
            { productCode: "40123", colorName: "Cream", hexColor: null, colorFamily: null },
          ],
        }),
      );

      expect(db.bead.createMany).toHaveBeenCalledWith({
        data: [
          {
            brandId: "brand-mh",
            productCode: "00123",
            colorName: "Cream",
            hexColor: null,
            colorFamily: null,
            line: "Glass Seed Beads",
            fromCatalogue: true,
          },
          {
            brandId: "brand-mh",
            productCode: "40123",
            colorName: "Cream",
            hexColor: null,
            colorFamily: null,
            fromCatalogue: true,
          },
        ],
        skipDuplicates: true,
      });
      expect(logged).toContain("[catalogue] Mill Hill: 2 added, 0 already present");
    });

    it("never creates a brand or a line", async () => {
      await run(dmcFile(), kreinikFile([{ line: "1/8 Ribbon", threads: [thread("002")] }]));

      expect(db.supplyBrand.create).not.toHaveBeenCalled();
      expect(db.supplyBrand.upsert).not.toHaveBeenCalled();
      expect(db.threadLine.create).not.toHaveBeenCalled();
      expect(db.threadLine.upsert).not.toHaveBeenCalled();
    });
  });

  describe("matching rows already there (D-85)", () => {
    function rowsInDatabase(rows: { id: string; colorCode: string; fromCatalogue: boolean }[]) {
      db.thread.findMany.mockResolvedValue(rows);
    }

    it("reads the rows already in each line before deciding what is missing", async () => {
      await run(dmcFile());

      expect(db.thread.findMany).toHaveBeenCalledWith({
        where: { lineId: "line-dmc" },
        select: { id: true, colorCode: true, fromCatalogue: true },
      });
    });

    it("matches Beth's hand-entered 967 and marks it, adding no second 967", async () => {
      rowsInDatabase([{ id: "beths-967", colorCode: "967", fromCatalogue: false }]);

      await run(dmcFile([thread("967")]));

      expect(db.thread.createMany).not.toHaveBeenCalled();
      expect(db.thread.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ["beths-967"] } },
        data: { fromCatalogue: true },
      });
      expect(logged).toContain(
        "[catalogue] DMC: 0 added, 1 already present, 1 marked as from the list",
      );
    });

    it("moves a near-identical code to the list's spelling instead of adding a second row", async () => {
      rowsInDatabase([{ id: "t1", colorCode: "b 5200", fromCatalogue: false }]);

      await run(dmcFile([thread("B5200")]));

      expect(db.thread.createMany).not.toHaveBeenCalled();
      expect(db.thread.update).toHaveBeenCalledWith({
        where: { id: "t1" },
        data: { colorCode: "B5200", fromCatalogue: true },
      });
      expect(logged).toContain("[catalogue] DMC: 0 added, 1 moved, 0 already present");
    });

    it("moves the row a corrected code names in formerCodes, and keeps formerCodes out of the row", async () => {
      rowsInDatabase([
        { id: "t1", colorCode: "3800", fromCatalogue: true },
        { id: "t2", colorCode: "310", fromCatalogue: true },
      ]);

      await run(dmcFile([thread("3880", { formerCodes: ["3800"] }), thread("310"), thread("321")]));

      expect(db.thread.update).toHaveBeenCalledWith({
        where: { id: "t1" },
        data: { colorCode: "3880", fromCatalogue: true },
      });
      const inserted = db.thread.createMany.mock.calls[0][0].data;
      expect(inserted.map((r: { colorCode: string }) => r.colorCode)).toEqual(["321"]);
      expect(inserted[0]).not.toHaveProperty("formerCodes");
    });

    it("unmarks a marked row the list no longer names, and logs it", async () => {
      rowsInDatabase([
        { id: "t868", colorCode: "868", fromCatalogue: true },
        { id: "t310", colorCode: "310", fromCatalogue: true },
      ]);

      await run(dmcFile([thread("310")]));

      expect(db.thread.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ["t868"] } },
        data: { fromCatalogue: false },
      });
      expect(logged).toContain(
        "[catalogue] DMC: 0 added, 1 already present, 1 no longer on the list",
      );
    });

    it("leaves a colour two rows match alone, and names both in the log", async () => {
      rowsInDatabase([
        { id: "a", colorCode: "b5200", fromCatalogue: false },
        { id: "b", colorCode: "B 5200", fromCatalogue: false },
      ]);

      await run(dmcFile([thread("B5200")]));

      expect(db.thread.createMany).not.toHaveBeenCalled();
      expect(db.thread.update).not.toHaveBeenCalled();
      expect(logged).toContain(
        '[catalogue] DMC: "B5200" left alone — 2 rows match it (b5200, B 5200)',
      );
    });

    it("names the line in a left-alone line when the fixture has several", async () => {
      rowsInDatabase([
        { id: "a", colorCode: "002hl", fromCatalogue: false },
        { id: "b", colorCode: "002 HL", fromCatalogue: false },
      ]);

      await run(
        kreinikFile([
          { line: "Fine #8 Braid", threads: [thread("002HL")] },
          { line: "Blending Filament", threads: [thread("001")] },
        ]),
      );

      expect(logged).toContain(
        '[catalogue] Kreinik · "Fine #8 Braid": "002HL" left alone — 2 rows match it (002hl, 002 HL)',
      );
    });

    it("skips a second fixture for a thread line another file already loads, so the two cannot unmark each other", async () => {
      await run(
        dmcFile([thread("310")]),
        file("dmc-extra.json", {
          brand: "DMC",
          supplyType: "THREAD",
          lines: [{ line: "", threads: [thread("321")] }],
        }),
      );

      expect(db.$transaction).toHaveBeenCalledTimes(1);
      expect(logged).toContain(
        '[catalogue] DMC: skipped — line "" is claimed by an earlier fixture in this run; one file per line',
      );
    });

    it("loads two files for one brand on different lines, and neither unmarks the other's rows", async () => {
      brandsInDatabase(
        {
          ...dmc,
          threadLines: [
            { id: "line-dmc", name: "" },
            { id: "line-le", name: "Light Effects" },
          ],
        },
        kreinik,
        millHill,
      );
      const rowsByLine: Record<
        string,
        { id: string; colorCode: string; fromCatalogue: boolean }[]
      > = {
        "line-dmc": [{ id: "t310", colorCode: "310", fromCatalogue: true }],
        "line-le": [{ id: "tE168", colorCode: "E168", fromCatalogue: true }],
      };
      db.thread.findMany.mockImplementation(
        async (args: { where: { lineId: string } }) => rowsByLine[args.where.lineId] ?? [],
      );

      await run(
        file("dmc-light-effects-threads.json", {
          brand: "DMC",
          supplyType: "THREAD",
          lines: [{ line: "Light Effects", threads: [thread("E168"), thread("E3821")] }],
        }),
        dmcFile([thread("310"), thread("321")]),
      );

      expect(db.$transaction).toHaveBeenCalledTimes(2);
      expect(logged.filter((l) => l.includes("skipped"))).toEqual([]);
      const inserted = db.thread.createMany.mock.calls.map(([args]) =>
        args.data.map((r: { lineId: string; colorCode: string }) => `${r.lineId} ${r.colorCode}`),
      );
      expect(inserted).toEqual([["line-le E3821"], ["line-dmc 321"]]);
      expect(db.thread.updateMany).toHaveBeenCalledTimes(1);
      expect(db.thread.updateMany).toHaveBeenCalledWith({
        where: { fromCatalogue: true, lineId: { notIn: ["line-le", "line-dmc"] } },
        data: { fromCatalogue: false },
      });
    });

    it("skips a second bead fixture for a brand another file already loads", async () => {
      const beads = (code: string) => ({
        brand: "Mill Hill",
        supplyType: "BEAD",
        beads: [{ productCode: code, colorName: "Cream", hexColor: null, colorFamily: null }],
      });

      await run(file("a.json", beads("00123")), file("b.json", beads("40123")));

      expect(db.$transaction).toHaveBeenCalledTimes(1);
      expect(logged).toContain(
        "[catalogue] Mill Hill: skipped — its beads are claimed by an earlier fixture in this run; one file per brand",
      );
    });

    it("unmarks marked threads in every line no fixture covers, such as one moved to another brand", async () => {
      db.thread.updateMany.mockResolvedValue({ count: 1 });

      await run(dmcFile());

      expect(db.thread.updateMany).toHaveBeenCalledWith({
        where: { fromCatalogue: true, lineId: { notIn: ["line-dmc"] } },
        data: { fromCatalogue: false },
      });
      expect(logged).toContain("[catalogue] 1 thread outside every list unmarked");
    });

    it("unmarks marked beads of every brand no bead fixture covers", async () => {
      db.bead.updateMany.mockResolvedValue({ count: 2 });

      await run(dmcFile());

      expect(db.bead.updateMany).toHaveBeenCalledWith({
        where: { fromCatalogue: true, brandId: { notIn: [] } },
        data: { fromCatalogue: false },
      });
      expect(logged).toContain("[catalogue] 2 beads outside every list unmarked");
    });

    it("keeps the marks of a fixture whose write failed, since its lines are still covered", async () => {
      db.$transaction.mockRejectedValueOnce(new Error("timeout"));

      await run(dmcFile());

      expect(db.thread.updateMany).toHaveBeenCalledWith({
        where: { fromCatalogue: true, lineId: { notIn: ["line-dmc"] } },
        data: { fromCatalogue: false },
      });
    });

    it("logs and carries on, never throwing, when the unmarking outside every list fails", async () => {
      db.thread.updateMany.mockRejectedValue(new Error("socket closed"));

      await expect(run(dmcFile())).resolves.toBeUndefined();
      expect(logged).toContain(
        "[catalogue] could not unmark rows outside every list: socket closed",
      );
    });

    it("matches a bead fixture's codes against the brand's beads the same way", async () => {
      db.bead.findMany.mockResolvedValue([
        { id: "b1", productCode: "00123", fromCatalogue: false },
      ]);

      await run(
        file("mill-hill-beads.json", {
          brand: "Mill Hill",
          supplyType: "BEAD",
          beads: [{ productCode: "00123", colorName: "Cream", hexColor: null, colorFamily: null }],
        }),
      );

      expect(db.bead.findMany).toHaveBeenCalledWith({
        where: { brandId: "brand-mh" },
        select: { id: true, productCode: true, fromCatalogue: true },
      });
      expect(db.bead.createMany).not.toHaveBeenCalled();
      expect(db.bead.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ["b1"] } },
        data: { fromCatalogue: true },
      });
    });
  });

  describe("parsing and resolving before writing", () => {
    it("parses every fixture before writing any", async () => {
      const events: string[] = [];
      db.thread.createMany.mockImplementation(async (args: { data: unknown[] }) => {
        events.push("write");
        return { count: args.data.length };
      });
      await loadCatalogues(
        db as unknown as CatalogueDb,
        [dmcFile(), { name: "broken.json", text: "{ not json" }],
        (message) => events.push(message.includes("skipped") ? "skip" : "count"),
      );

      expect(events).toEqual(["skip", "write", "count"]);
    });

    it("writes nothing for a fixture whose second line is missing, even though its first exists", async () => {
      await run(
        kreinikFile([
          { line: "Very Fine #4 Braid", threads: [thread("002")] },
          { line: "1/8 Ribbon", threads: [thread("002")] },
        ]),
      );

      expect(db.$transaction).not.toHaveBeenCalled();
      expect(db.thread.createMany).not.toHaveBeenCalled();
    });
  });

  describe("skipping a fixture it cannot place, never throwing", () => {
    it.each<[string, CatalogueFile, string]>([
      [
        "a file that is not JSON",
        { name: "broken.json", text: "{ not json" },
        "[catalogue] broken.json: skipped — not valid JSON",
      ],
      [
        "a file failing its schema",
        file("bad.json", {
          brand: "DMC",
          supplyType: "THREAD",
          lines: [{ line: "", threads: [{ colorCode: "310" }] }],
        }),
        "[catalogue] bad.json: skipped — fails the fixture schema at lines.0.threads.0.colorName",
      ],
      [
        "a brand that is missing",
        file("anchor.json", {
          brand: "Anchor",
          supplyType: "THREAD",
          lines: [{ line: "", threads: [thread("1")] }],
        }),
        '[catalogue] Anchor: skipped — no brand "Anchor"',
      ],
      [
        "a brand of another supply type",
        file("mh.json", {
          brand: "Mill Hill",
          supplyType: "THREAD",
          lines: [{ line: "", threads: [thread("1")] }],
        }),
        '[catalogue] Mill Hill: skipped — brand "Mill Hill" is a BEAD brand, not THREAD',
      ],
      [
        "a missing line",
        kreinikFile([{ line: "1/8 Ribbon", threads: [thread("002")] }]),
        '[catalogue] Kreinik: skipped — no line "1/8 Ribbon" under brand "Kreinik"',
      ],
    ])("skips %s, logs why and loads the next fixture", async (_, bad, message) => {
      await expect(run(bad, dmcFile())).resolves.toBeUndefined();

      expect(logged.filter((m) => m.startsWith(message))).toHaveLength(1);
      expect(db.thread.createMany).toHaveBeenCalledTimes(1);
      expect(db.thread.createMany.mock.calls[0][0].data[0].brandId).toBe("brand-dmc");
    });

    it("skips a brand name that matches more than one brand of its type", async () => {
      brandsInDatabase(kreinik, { ...kreinik, id: "brand-kreinik-2", name: "kreinik" });

      await run(kreinikFile([{ line: "Fine #8 Braid", threads: [thread("002")] }]));

      expect(logged).toContain(
        '[catalogue] Kreinik: skipped — 2 brands match "Kreinik"; rename one so exactly one does',
      );
      expect(db.thread.createMany).not.toHaveBeenCalled();
    });

    it("places a fixture when a same-named brand of another type exists beside the right one", async () => {
      brandsInDatabase(dmc, { ...millHill, id: "brand-dmc-beads", name: "DMC" });

      await run(dmcFile());

      expect(db.thread.createMany.mock.calls[0][0].data[0].brandId).toBe("brand-dmc");
    });

    it("skips a fixture whose write fails, without printing a database address", async () => {
      db.thread.createMany.mockRejectedValueOnce(
        new Error("connect failed: postgresql://beth:secret@ep-x.neon.tech/neondb?sslmode=require"),
      );

      await expect(
        run(dmcFile(), kreinikFile([{ line: "Fine #8 Braid", threads: [thread("002")] }])),
      ).resolves.toBeUndefined();

      const failure = logged.find((m) => m.startsWith("[catalogue] DMC:"));
      expect(failure).toBe(
        "[catalogue] DMC: skipped — the write failed: connect failed: [database URL]",
      );
      expect(logged.join("\n")).not.toMatch(/secret|neon\.tech/);
      expect(logged).toContain("[catalogue] Kreinik: 1 added, 0 already present");
    });

    it("skips every fixture, without throwing, when the brand lookup itself fails", async () => {
      db.supplyBrand.findMany.mockRejectedValue(new Error("socket closed"));

      await expect(run(dmcFile())).resolves.toBeUndefined();

      expect(logged).toContain("[catalogue] DMC: skipped — the lookup failed: socket closed");
    });
  });
});

describe("applyCatalogues", () => {
  let folder: string;

  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), "catalogues-"));
  });

  afterEach(() => {
    rmSync(folder, { recursive: true, force: true });
  });

  it("loads every JSON file in the folder, in name order, ignoring anything else", async () => {
    writeFileSync(join(folder, "b-dmc.json"), dmcFile().text);
    writeFileSync(
      join(folder, "a-kreinik.json"),
      kreinikFile([{ line: "Fine #8 Braid", threads: [thread("002")] }]).text,
    );
    writeFileSync(join(folder, "README.md"), "# not a fixture");

    await applyCatalogues(db as unknown as CatalogueDb, folder, log);

    expect(logged).toEqual([
      "[catalogue] Kreinik: 1 added, 0 already present",
      "[catalogue] DMC: 2 added, 0 already present",
    ]);
  });

  it("logs and carries on, never throwing, when the folder cannot be read", async () => {
    const missing = join(folder, "nowhere");

    await expect(
      applyCatalogues(db as unknown as CatalogueDb, missing, log),
    ).resolves.toBeUndefined();

    expect(logged).toEqual([
      expect.stringMatching(/^\[catalogue\] stopped before loading anything: /),
    ]);
  });

  it("logs when there are no fixtures", async () => {
    await applyCatalogues(db as unknown as CatalogueDb, folder, log);

    expect(logged).toEqual(["[catalogue] no fixtures found"]);
  });
});

describe("withinTimeLimit", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("waits for a load that finishes, logs nothing, and leaves no timer behind", async () => {
    const logged: string[] = [];

    await withinTimeLimit(Promise.resolve(), 1_000, (line) => logged.push(line));

    expect(logged).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("gives up on a database that never answers, so the build is not held", async () => {
    const logged: string[] = [];
    const settled = withinTimeLimit(new Promise<void>(() => {}), 1_000, (line) =>
      logged.push(line),
    );

    await vi.advanceTimersByTimeAsync(1_000);
    await settled;

    expect(logged).toEqual([
      "[catalogue] stopped: no answer within 1 seconds; the next deploy adds what is missing",
    ]);
  });

  it("logs a load that throws instead of passing the error on", async () => {
    const logged: string[] = [];

    await withinTimeLimit(Promise.reject(new Error("socket closed")), 1_000, (line) =>
      logged.push(line),
    );

    expect(logged).toEqual(["[catalogue] stopped: socket closed"]);
    expect(vi.getTimerCount()).toBe(0);
  });
});
