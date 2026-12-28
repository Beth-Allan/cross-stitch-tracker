import { describe, it, expect } from "vitest";
import { beadSearchResult, specialtySearchResult, threadSearchResult } from "./search-results";
import type { SupplySearchResult } from "./types";
import { DMC_LINE, createMockBead, createMockThreadLine } from "@/__tests__/mocks";

describe("a catalogue row as a search result", () => {
  it("keeps a colour with no published value as null, never a blank string", () => {
    const [result] = [
      {
        id: "t-k",
        colorCode: "002",
        colorName: "Gold",
        hexColor: null,
        brandId: "brand-k",
        brand: { id: "brand-k", name: "Kreinik" },
        line: createMockThreadLine(),
      },
    ].map((row) => threadSearchResult(row as never));

    expect(result.hexColor).toBeNull();
  });

  it("carries a discontinued thread's mark and note into its result", () => {
    const [result] = [
      {
        id: "t-3887",
        colorCode: "3887",
        colorName: "Ultra Light Lavender",
        hexColor: "#C8C8F0",
        discontinued: true,
        substituteNote: "Usual swap: 3837 or 208",
        brandId: "brand-1",
        brand: { id: "brand-1", name: "DMC" },
        line: createMockThreadLine(),
      },
    ].map((row) => threadSearchResult(row as never));

    expect(result).toMatchObject({
      discontinued: true,
      substituteNote: "Usual swap: 3837 or 208",
    });
  });

  it("carries a discontinued bead's mark and note into its result", () => {
    const [result] = [
      {
        ...createMockBead({ id: "b-02044", productCode: "02044", colorName: "Allspice" }),
        discontinued: true,
        substituteNote: "Try 02038",
        brand: { id: "brand-2", name: "Mill Hill" },
      },
    ].map((row) => beadSearchResult(row as never));

    expect(result).toMatchObject({ discontinued: true, substituteNote: "Try 02038" });
  });

  it("transforms ThreadWithBrand to SupplySearchResult", () => {
    const results = [
      {
        id: "t-1",
        colorCode: "310",
        colorName: "Black",
        hexColor: "#000000",
        brandId: "brand-1",
        brand: { id: "brand-1", name: "DMC" },
        line: createMockThreadLine(),
      },
    ].map((row) => threadSearchResult(row as never));

    expect(results).toEqual<SupplySearchResult[]>([
      {
        id: "t-1",
        type: "THREAD",
        code: "310",
        name: "Black",
        brandName: "DMC",
        lineName: null,
        brandId: "brand-1",
        hexColor: "#000000",
        line: DMC_LINE,
      },
    ]);
  });

  it("transforms BeadWithBrand to SupplySearchResult", () => {
    const results = [
      {
        id: "b-1",
        productCode: "00123",
        colorName: "Red",
        hexColor: "#FF0000",
        brandId: "brand-2",
        brand: { id: "brand-2", name: "Mill Hill" },
      },
    ].map((row) => beadSearchResult(row as never));

    expect(results).toEqual<SupplySearchResult[]>([
      {
        id: "b-1",
        type: "BEAD",
        code: "00123",
        name: "Red",
        brandName: "Mill Hill",
        lineName: null,
        brandId: "brand-2",
        hexColor: "#FF0000",
        line: null,
      },
    ]);
  });

  it("transforms SpecialtyItemWithBrand to SupplySearchResult", () => {
    const results = [
      {
        id: "s-1",
        productCode: "K001",
        colorName: "Gold Braid",
        hexColor: "#FFD700",
        brandId: "brand-3",
        brand: { id: "brand-3", name: "Kreinik" },
      },
    ].map((row) => specialtySearchResult(row as never));

    expect(results).toEqual<SupplySearchResult[]>([
      {
        id: "s-1",
        type: "SPECIALTY",
        code: "K001",
        name: "Gold Braid",
        brandName: "Kreinik",
        lineName: null,
        brandId: "brand-3",
        hexColor: "#FFD700",
        line: null,
      },
    ]);
  });

  it("names the line of a thread in a several-line brand, so two 002s can be told apart", () => {
    const results = [
      {
        id: "t-vf4",
        colorCode: "002",
        colorName: "Gold",
        hexColor: "#C9A43A",
        brandId: "brand-k",
        brand: { id: "brand-k", name: "Kreinik" },
        line: createMockThreadLine({ name: "Very Fine #4 Braid" }),
      },
      {
        id: "t-f8",
        colorCode: "002",
        colorName: "Gold",
        hexColor: "#C9A43A",
        brandId: "brand-k",
        brand: { id: "brand-k", name: "Kreinik" },
        line: createMockThreadLine({ name: "Fine #8 Braid" }),
      },
    ].map((row) => threadSearchResult(row as never));

    expect(results.map((r) => r.lineName)).toEqual(["Very Fine #4 Braid", "Fine #8 Braid"]);
  });

  it("names a bead's line from the bead itself", () => {
    const [result] = [
      {
        id: "b-557",
        productCode: "00557",
        colorName: "Gold",
        hexColor: "#C9A43A",
        brandId: "brand-2",
        brand: { id: "brand-2", name: "Mill Hill" },
        line: "Glass Seed",
      },
    ].map((row) => beadSearchResult(row as never));

    expect(result.lineName).toBe("Glass Seed");
  });
});
