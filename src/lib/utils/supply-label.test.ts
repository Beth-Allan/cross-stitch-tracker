import { describe, expect, it } from "vitest";
import { brandWithLine, customBrandName, lineNameOf } from "./supply-label";

describe("lineNameOf", () => {
  it("keeps a named line", () => {
    expect(lineNameOf("Very Fine #4 Braid")).toBe("Very Fine #4 Braid");
  });

  it("reads a one-line brand's unnamed line as no line", () => {
    expect(lineNameOf("")).toBeNull();
  });

  it("reads a blank name as no line", () => {
    expect(lineNameOf("   ")).toBeNull();
  });

  it("reads a missing line as no line", () => {
    expect(lineNameOf(null)).toBeNull();
    expect(lineNameOf(undefined)).toBeNull();
  });

  it("trims the name it keeps", () => {
    expect(lineNameOf(" Fine #8 Braid ")).toBe("Fine #8 Braid");
  });
});

describe("brandWithLine", () => {
  it("puts the line after the brand", () => {
    expect(brandWithLine("Kreinik", "Very Fine #4 Braid")).toBe("Kreinik · Very Fine #4 Braid");
  });

  it("leaves a brand with no line name as it is", () => {
    expect(brandWithLine("DMC", null)).toBe("DMC");
    expect(brandWithLine("DMC", "")).toBe("DMC");
    expect(brandWithLine("DMC", undefined)).toBe("DMC");
  });

  it("shows the line alone when the brand's name is not known", () => {
    expect(brandWithLine("", "Fine #8 Braid")).toBe("Fine #8 Braid");
  });
});

describe("customBrandName", () => {
  it("names the brand a quick-added supply with no brand chosen is filed under", () => {
    expect(customBrandName("THREAD")).toBe("Custom (Thread)");
    expect(customBrandName("BEAD")).toBe("Custom (Bead)");
    expect(customBrandName("SPECIALTY")).toBe("Custom (Specialty)");
  });
});
