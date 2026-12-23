import { describe, expect, it } from "vitest";
import {
  SUPPLY_CATALOG_PAGE_SIZE,
  supplyCatalogPage,
  type SupplyCatalogQuery,
  type SupplyKey,
} from "./supply-catalog-page";

const FIRST_PAGE: SupplyCatalogQuery = {
  tab: "threads",
  brand: "",
  family: null,
  q: "",
  sort: "code",
  dir: "asc",
  page: 1,
};

function key(overrides: Partial<SupplyKey> & { id: string }): SupplyKey {
  return {
    code: overrides.id,
    name: `Colour ${overrides.id}`,
    brandId: "brand-dmc",
    brandName: "DMC",
    lineName: null,
    colorFamily: null,
    ...overrides,
  };
}

const idsFor = (keys: SupplyKey[], query: Partial<SupplyCatalogQuery> = {}) =>
  supplyCatalogPage(keys, { ...FIRST_PAGE, ...query }).ids;

/** Codes 1 to 130, handed over in the text order a database gives: 1, 10, 100, 101… */
const manyKeys = Array.from({ length: 130 }, (_, i) => key({ id: String(i + 1) })).sort((a, b) =>
  a.code < b.code ? -1 : 1,
);

describe("supplyCatalogPage", () => {
  describe("pages", () => {
    it("cuts the pages after ordering, so page two carries on where page one stopped", () => {
      expect(SUPPLY_CATALOG_PAGE_SIZE).toBe(60);
      const first = idsFor(manyKeys);
      const second = idsFor(manyKeys, { page: 2 });
      const third = idsFor(manyKeys, { page: 3 });

      expect([first[0], first.at(-1), first.length]).toEqual(["1", "60", 60]);
      expect([second[0], second.at(-1), second.length]).toEqual(["61", "120", 60]);
      expect([third[0], third.at(-1), third.length]).toEqual(["121", "130", 10]);
    });

    it("shows the last page when the address asks past the end", () => {
      const shown = supplyCatalogPage(manyKeys, { ...FIRST_PAGE, page: 99 });

      expect(shown).toMatchObject({ page: 3, totalPages: 3 });
      expect(shown.ids[0]).toBe("121");
    });

    it.each([0, -4])("shows the first page when the address asks for page %i", (page) => {
      expect(supplyCatalogPage(manyKeys, { ...FIRST_PAGE, page })).toMatchObject({ page: 1 });
    });

    it("has no pages when nothing matches", () => {
      expect(supplyCatalogPage(manyKeys, { ...FIRST_PAGE, q: "zebra" })).toEqual({
        ids: [],
        page: 1,
        totalPages: 0,
      });
    });

    it("counts the pages of what matches, not of the catalogue", () => {
      // "Colour 13" and "Colour 130", and 113
      expect(supplyCatalogPage(manyKeys, { ...FIRST_PAGE, q: "13" })).toEqual({
        ids: ["13", "113", "130"],
        page: 1,
        totalPages: 1,
      });
    });
  });

  describe("search", () => {
    const keys = [
      key({ id: "a", code: "310", name: "Black" }),
      key({ id: "b", code: "B5200", name: "Snow White" }),
      key({ id: "c", code: "3865", name: "Winter White" }),
      key({ id: "d", code: "100%", name: "Odd_Name" }),
    ];

    it("finds a colour by part of its code or its name, in any capitals", () => {
      expect(idsFor(keys, { q: "b5" })).toEqual(["b"]);
      expect(idsFor(keys, { q: "WHITE" })).toEqual(["c", "b"]);
    });

    it("takes % and _ as typed, not as a database's wildcards", () => {
      expect(idsFor(keys, { q: "%" })).toEqual(["d"]);
      expect(idsFor(keys, { q: "_" })).toEqual(["d"]);
    });
  });

  describe("filters", () => {
    const keys = [
      key({ id: "310", colorFamily: "BLACK" }),
      key({ id: "321", colorFamily: "RED" }),
      key({ id: "002", colorFamily: null, brandId: "brand-kr", brandName: "Kreinik" }),
      key({ id: "003", colorFamily: "RED", brandId: "brand-kr", brandName: "Kreinik" }),
    ];

    it("keeps one brand's colours", () => {
      expect(idsFor(keys, { brand: "brand-kr" })).toEqual(["002", "003"]);
    });

    it("finds a match that sits past the first page of the whole catalogue", () => {
      const late = key({ id: "9999", colorFamily: "GREEN" });

      expect(idsFor([...manyKeys, late], { family: "GREEN" })).toEqual(["9999"]);
    });

    it("applies the brand, the colour family and the search together", () => {
      expect(idsFor(keys, { brand: "brand-kr", family: "RED", q: "3" })).toEqual(["003"]);
      expect(idsFor(keys, { brand: "brand-kr", family: "RED", q: "310" })).toEqual([]);
    });

    it("shows colours with no family under Unclassified, and only them", () => {
      expect(idsFor(keys, { family: "unclassified" })).toEqual(["002"]);
    });

    it("ignores a colour family left in the address on a tab without that filter", () => {
      expect(idsFor(keys, { tab: "beads", family: "RED" })).toHaveLength(4);
    });
  });

  describe("order", () => {
    it("settles one code in several lines by brand, then line", () => {
      const row = (id: string, brandName: string, lineName: string | null) =>
        key({ id, code: "002", brandId: brandName, brandName, lineName });

      expect(
        idsFor([
          row("k3", "Kreinik", "Very Fine #4 Braid"),
          row("k1", "Kreinik", "Blending Filament"),
          row("d", "DMC", null),
          row("k2", "Kreinik", "Fine #8 Braid"),
        ]),
      ).toEqual(["d", "k1", "k2", "k3"]);
    });

    const named = [
      key({ id: "1", name: "Red", colorFamily: "RED" }),
      key({ id: "2", name: "Blue", colorFamily: null }),
      key({ id: "10", name: "Blue", colorFamily: "BLUE" }),
    ];

    it("orders by name, equal names staying in code order both ways", () => {
      expect(idsFor(named, { sort: "name" })).toEqual(["2", "10", "1"]);
      expect(idsFor(named, { sort: "name", dir: "desc" })).toEqual(["1", "2", "10"]);
    });

    it("orders by brand with its line, as the column reads", () => {
      const keys = [
        key({ id: "1", brandName: "Kreinik", lineName: "Fine #8 Braid" }),
        key({ id: "2", brandName: "Kreinik", lineName: "Blending Filament" }),
        key({ id: "3", brandName: "DMC" }),
      ];

      expect(idsFor(keys, { sort: "brand" })).toEqual(["3", "2", "1"]);
    });

    it("orders a thread with no family where the column reads Unclassified, last", () => {
      expect(idsFor(named, { sort: "family" })).toEqual(["10", "1", "2"]);
    });

    it("orders a bead with no family first, where its column is blank", () => {
      expect(idsFor(named, { tab: "beads", sort: "family" })).toEqual(["2", "10", "1"]);
    });

    it("falls back to code order for a family sort on specialty items, which have no such column", () => {
      expect(idsFor(named, { tab: "specialty", sort: "family" })).toEqual(["1", "2", "10"]);
    });
  });
});
