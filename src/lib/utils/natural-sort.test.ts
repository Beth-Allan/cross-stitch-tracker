import { describe, expect, it } from "vitest";
import dmcFixture from "../../../prisma/fixtures/dmc-threads.json";
import { naturalSortByCode } from "./natural-sort";

describe("naturalSortByCode", () => {
  it("sorts numeric codes by numeric value (310 before 3761)", () => {
    expect(naturalSortByCode("310", "3761")).toBeLessThan(0);
  });

  it("sorts numeric codes by numeric value (500 before 3761)", () => {
    expect(naturalSortByCode("3761", "500")).toBeGreaterThan(0);
  });

  it("returns 0 for equal codes", () => {
    expect(naturalSortByCode("334", "334")).toBe(0);
  });

  it("places text codes after numeric codes (Blanc after 310)", () => {
    expect(naturalSortByCode("Blanc", "310")).toBeGreaterThan(0);
  });

  it("places numeric codes before text codes (310 before Blanc)", () => {
    expect(naturalSortByCode("310", "Blanc")).toBeLessThan(0);
  });

  it("sorts text codes alphabetically (Blanc before Ecru)", () => {
    expect(naturalSortByCode("Blanc", "Ecru")).toBeLessThan(0);
  });

  it("sorts text codes alphabetically (Ecru after Blanc)", () => {
    expect(naturalSortByCode("Ecru", "Blanc")).toBeGreaterThan(0);
  });

  it("sorts a full array of mixed codes in natural order", () => {
    const codes = ["334", "3761", "500", "150", "Blanc", "Ecru"];
    const sorted = codes.sort(naturalSortByCode);
    expect(sorted).toEqual(["150", "334", "500", "3761", "Blanc", "Ecru"]);
  });

  it("returns 0 for equal text codes", () => {
    expect(naturalSortByCode("Blanc", "Blanc")).toBe(0);
  });

  it("sorts a suffixed code straight after its own number (002 before 002HL before 002V)", () => {
    expect(naturalSortByCode("002", "002HL")).toBeLessThan(0);
    expect(naturalSortByCode("002HL", "002V")).toBeLessThan(0);
  });

  it("sorts a suffixed code before the next number up (002V before 100)", () => {
    expect(naturalSortByCode("002V", "100")).toBeLessThan(0);
    expect(naturalSortByCode("5505", "002HL")).toBeGreaterThan(0);
  });

  it("sorts suffixed codes among the numbers, with text codes still last", () => {
    const codes = ["5505", "002V", "Ecru", "100", "002HL", "Blanc", "002", "001"];
    expect(codes.sort(naturalSortByCode)).toEqual([
      "001",
      "002",
      "002HL",
      "002V",
      "100",
      "5505",
      "Blanc",
      "Ecru",
    ]);
  });

  it("gives two spellings of one number a fixed order (01 before 1)", () => {
    expect(naturalSortByCode("01", "1")).toBeLessThan(0);
    expect(naturalSortByCode("1", "01")).toBeGreaterThan(0);
  });

  it("keeps a code that starts with a symbol after the numbers, as before (#4 after 5505)", () => {
    expect(["#4", "5505", "001"].sort(naturalSortByCode)).toEqual(["001", "5505", "#4"]);
  });

  it("leaves DMC's whole list in its old order: numbers by value, then text codes alphabetically", () => {
    const codes = dmcFixture.lines.flatMap((line) => line.threads.map((t) => t.colorCode));
    const isNumber = (code: string) => /^\d+$/.test(code);
    const oldOrder = [
      ...codes.filter(isNumber).sort((a, b) => Number(a) - Number(b)),
      ...codes.filter((code) => !isNumber(code)).sort((a, b) => a.localeCompare(b)),
    ];

    expect([...codes].sort(naturalSortByCode)).toEqual(oldOrder);
  });
});
