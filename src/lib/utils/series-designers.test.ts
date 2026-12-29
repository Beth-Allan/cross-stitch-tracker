import { describe, expect, it } from "vitest";
import { designersOfCharts, shortDesignerNames } from "./series-designers";

const nora = { id: "d1", name: "Nora Corbett" };
const haed = { id: "d2", name: "Heaven and Earth Designs" };
const teresa = { id: "d3", name: "Teresa Wentzler" };
const lavender = { id: "d4", name: "Lavender & Lace" };

describe("designersOfCharts", () => {
  it("names each designer once, whoever has most charts first", () => {
    const charts = [{ designer: haed }, { designer: nora }, { designer: nora }];

    expect(designersOfCharts(charts)).toEqual([nora, haed]);
  });

  it("puts designers with as many charts as each other in name order", () => {
    const charts = [{ designer: teresa }, { designer: nora }, { designer: haed }];

    expect(designersOfCharts(charts)).toEqual([haed, nora, teresa]);
  });

  it("passes over a chart with no designer", () => {
    expect(designersOfCharts([{ designer: null }, { designer: nora }])).toEqual([nora]);
    expect(designersOfCharts([{ designer: null }])).toEqual([]);
    expect(designersOfCharts([])).toEqual([]);
  });
});

describe("shortDesignerNames", () => {
  it("names up to three designers in full", () => {
    expect(shortDesignerNames([nora])).toBe("Nora Corbett");
    expect(shortDesignerNames([nora, teresa])).toBe("Nora Corbett and Teresa Wentzler");
    expect(shortDesignerNames([nora, teresa, lavender])).toBe(
      "Nora Corbett, Teresa Wentzler and Lavender & Lace",
    );
  });

  it("names two and counts the rest past three", () => {
    expect(shortDesignerNames([nora, teresa, lavender, haed])).toBe(
      "Nora Corbett, Teresa Wentzler and 2 more",
    );
  });
});
