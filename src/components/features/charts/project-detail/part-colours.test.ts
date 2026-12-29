import { describe, expect, it } from "vitest";
import {
  createMockBead,
  createMockProjectBead,
  createMockProjectSpecialty,
  createMockProjectThread,
  createMockSpecialtyItem,
  createMockSupplyBrand,
  createMockThread,
  createMockThreadLine,
} from "@/__tests__/mocks";
import type { ProjectBeadWithBead, ProjectSpecialtyWithItem } from "@/types/supply";
import { projectColours } from "./part-colours";

const thread = (id: string, colorCode: string, brandName = "DMC", lineName = "") => ({
  ...createMockProjectThread({ id }),
  thread: {
    ...createMockThread({ colorCode, colorName: "Black", hexColor: "#000000" }),
    brand: createMockSupplyBrand({ name: brandName }),
    line: createMockThreadLine({ name: lineName }),
  },
});
const bead: ProjectBeadWithBead = {
  ...createMockProjectBead({ id: "pb-1" }),
  bead: {
    ...createMockBead({ id: "b-1", productCode: "00123", colorName: "Cream", hexColor: null }),
    brand: createMockSupplyBrand({ name: "Mill Hill" }),
  },
};
const charm: ProjectSpecialtyWithItem = {
  ...createMockProjectSpecialty({ id: "ps-1" }),
  specialtyItem: {
    ...createMockSpecialtyItem({ productCode: "C1", colorName: "Bee", hexColor: "#ffcc00" }),
    brand: createMockSupplyBrand({ name: "Charms Co" }),
  },
};

describe("projectColours", () => {
  it("lists threads by number, then beads, then specialty items", () => {
    const colours = projectColours({
      threads: [thread("t-3761", "3761"), thread("t-310", "310")],
      beads: [bead],
      specialty: [charm],
    });

    expect(colours.map(({ id }) => id)).toEqual(["t-310", "t-3761", "pb-1", "ps-1"]);
    expect(colours[2]).toEqual({
      id: "pb-1",
      supplyId: "b-1",
      code: "00123",
      name: "Cream",
      brand: "Mill Hill",
      hexColor: null,
      takesStitches: false,
    });
    expect(colours.map(({ takesStitches }) => takesStitches)).toEqual([true, true, false, false]);
  });

  it("names the brand only where the project's colours come from more than one", () => {
    const oneBrand = projectColours({
      threads: [thread("a", "310"), thread("b", "321")],
      beads: [],
      specialty: [],
    });
    const two = projectColours({
      threads: [thread("a", "310"), thread("b", "310", "Kreinik", "Very Fine #4 Braid")],
      beads: [],
      specialty: [],
    });

    expect(oneBrand.map(({ brand }) => brand)).toEqual([null, null]);
    expect(two.map(({ brand }) => brand)).toEqual(["DMC", "Kreinik · Very Fine #4 Braid"]);
  });
});
