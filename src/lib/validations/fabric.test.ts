import { describe, expect, it } from "vitest";
import { fabricBrandSchema, fabricSchema } from "./fabric";

describe("fabricBrandSchema", () => {
  it("stores a blank website as absent rather than failing the URL rule", () => {
    expect(fabricBrandSchema.parse({ name: "Zweigart", website: "   " }).website).toBeNull();
  });

  it("still rejects a website that is not a link", () => {
    expect(() => fabricBrandSchema.parse({ name: "Zweigart", website: "nope" })).toThrow(
      "Must be a valid URL",
    );
  });
});

describe("fabricSchema", () => {
  const validFabric = {
    name: "28ct Cashel",
    brandId: "brand-1",
    count: 28,
    type: "Linen",
    colorFamily: "Cream",
    colorType: "Cream",
  };

  it("reads a cleared project link as no link", () => {
    expect(fabricSchema.parse({ ...validFabric, linkedProjectId: "" }).linkedProjectId).toBeNull();
  });

  it("refuses a count past what the database can hold, naming its box", () => {
    const result = fabricSchema.safeParse({ ...validFabric, count: 2147483648 });

    expect(result.error?.issues[0].message).toBe(
      "Count is too big to save. The largest number it can hold is 2,147,483,647.",
    );
  });
});
