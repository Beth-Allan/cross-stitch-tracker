import { describe, expect, it } from "vitest";
import { orderByBrand } from "./search-order";
import type { SupplySearchResult } from "./types";

const NONE = new Set<string>();

function result(brandName: string, code: string, name: string): SupplySearchResult {
  return {
    id: `${brandName} ${code}`,
    type: "THREAD",
    code,
    name,
    brandName,
    lineName: null,
    brandId: `brand-${brandName}`,
    hexColor: null,
    line: null,
  };
}

function ids(results: SupplySearchResult[]): string[] {
  return results.map((r) => r.id);
}

describe("orderByBrand", () => {
  it("keeps each brand's matches together, brands in alphabetical order", () => {
    const results = [
      result("DMC", "321", "Red"),
      result("Kreinik", "321J", "Dark Gold"),
      result("Weeks Dye Works", "1321", "Williamsburg"),
      result("Kreinik", "3215", "Peridot"),
      result("DMC", "E321", "Red Ruby"),
    ];

    expect(ids(orderByBrand(results, "32", NONE))).toEqual([
      "DMC 321",
      "DMC E321",
      "Kreinik 321J",
      "Kreinik 3215",
      "Weeks Dye Works 1321",
    ]);
  });

  it("puts the brand that has the exact number first, and that colour first in it", () => {
    const results = [
      result("DMC", "4100", "Summer Breeze"),
      result("Kreinik", "0100", "Made Up"),
      result("Kreinik", "100", "White"),
    ];

    expect(ids(orderByBrand(results, "100", NONE))).toEqual([
      "Kreinik 100",
      "Kreinik 0100",
      "DMC 4100",
    ]);
  });

  it("counts an exact name as exact, whatever its capitals or the spaces round it", () => {
    const results = [
      result("DMC", "939", "Very Dark Navy Blue"),
      result("Weeks Dye Works", "1305", "Navy Made Up"),
      result("Weeks Dye Works", "1306", "Navy"),
    ];

    expect(ids(orderByBrand(results, " navy ", NONE))).toEqual([
      "Weeks Dye Works 1306",
      "Weeks Dye Works 1305",
      "DMC 939",
    ]);
  });

  it("counts a name printed with a curly apostrophe as exact when a straight one is typed", () => {
    const results = [
      result("DMC", "1", "Queen Anne's Lace Made Up"),
      result("Weeks Dye Works", "1098", "Queen Anne\u2019s Lace"),
    ];

    expect(ids(orderByBrand(results, "queen anne's lace", NONE))).toEqual([
      "Weeks Dye Works 1098",
      "DMC 1",
    ]);
  });

  it("puts colours already added last within their own brand", () => {
    const results = [
      result("DMC", "310", "Black"),
      result("DMC", "E310", "Ebony"),
      result("Kreinik", "3100", "Made Up"),
    ];

    expect(ids(orderByBrand(results, "310", new Set(["DMC 310"])))).toEqual([
      "DMC E310",
      "DMC 310",
      "Kreinik 3100",
    ]);
  });
});
