import { describe, expect, it } from "vitest";
import { createProjectSupplies, createSupplyRollup } from "@/__tests__/mocks";
import { calculateFormalKitPercent, calculateKittingPercent, isStillToBuy } from "./kitting";

describe("isStillToBuy", () => {
  it("is true while less is in hand than the line needs", () => {
    expect(isStillToBuy({ quantityRequired: 4, quantityAcquired: 0 })).toBe(true);
    expect(isStillToBuy({ quantityRequired: 4, quantityAcquired: 3 })).toBe(true);
  });

  it("is false once the need is met or passed", () => {
    expect(isStillToBuy({ quantityRequired: 4, quantityAcquired: 4 })).toBe(false);
    expect(isStillToBuy({ quantityRequired: 4, quantityAcquired: 9 })).toBe(false);
  });

  it("is true for an unknown need, whatever has been bought", () => {
    expect(isStillToBuy({ quantityRequired: null, quantityAcquired: 0 })).toBe(true);
    expect(isStillToBuy({ quantityRequired: null, quantityAcquired: 5 })).toBe(true);
  });
});

describe("calculateKittingPercent", () => {
  it("weighs a 30-skein colour and the fabric the same", () => {
    const supplies = createSupplyRollup([{ quantityRequired: 30, quantityAcquired: 0 }]);

    expect(calculateKittingPercent(supplies, true)).toBe(50);
    expect(calculateKittingPercent(supplies, false)).toBe(0);
  });

  it("counts a part-bought line in proportion", () => {
    const supplies = createSupplyRollup([{ quantityRequired: 4, quantityAcquired: 3 }]);

    expect(calculateKittingPercent(supplies, false)).toBe(38);
  });

  it("reads 0% with no supplies recorded, fabric or not", () => {
    expect(calculateKittingPercent(createSupplyRollup([]), true)).toBe(0);
    expect(calculateKittingPercent(createSupplyRollup([]), false)).toBe(0);
  });

  it("never rounds a started kit down to 0%", () => {
    const untouched = Array.from({ length: 6 }, () => ({
      quantityRequired: 1,
      quantityAcquired: 0,
    }));
    const oneSkeinOfThirty = [{ quantityRequired: 30, quantityAcquired: 1 }, ...untouched];

    // A thirtieth of one item out of eight is 0.4%.
    expect(calculateKittingPercent(createSupplyRollup(oneSkeinOfThirty), false)).toBe(1);
    expect(calculateKittingPercent(createSupplyRollup(untouched), false)).toBe(0);
  });

  it("reads 100% only when every line and the fabric are in hand", () => {
    const full = Array.from({ length: 199 }, () => ({ quantityRequired: 3, quantityAcquired: 3 }));
    const oneSkeinShort = [...full.slice(1), { quantityRequired: 3, quantityAcquired: 2 }];

    expect(calculateKittingPercent(createSupplyRollup(full), true)).toBe(100);
    expect(calculateKittingPercent(createSupplyRollup(full), false)).toBe(99);
    expect(calculateKittingPercent(createSupplyRollup(oneSkeinShort), true)).toBe(99);
  });
});

describe("calculateFormalKitPercent", () => {
  const bought = { quantityRequired: 2, quantityAcquired: 2 };
  const unbought = { quantityRequired: 2, quantityAcquired: 0 };

  it("KIT-008: reads 100% with nothing listed", () => {
    expect(calculateFormalKitPercent(createProjectSupplies())).toBe(100);
  });

  it("KIT-008: counts every listed thread as in hand, bought or not, known need or not", () => {
    const supplies = createProjectSupplies({
      threads: [unbought, { quantityRequired: null, quantityAcquired: 0 }],
    });

    expect(calculateFormalKitPercent(supplies)).toBe(100);
  });

  it("KIT-008: still counts a listed bead or specialty item as missing until it is bought", () => {
    // The fabric and one thread in hand, one item of three missing.
    expect(
      calculateFormalKitPercent(createProjectSupplies({ threads: [unbought], beads: [unbought] })),
    ).toBe(67);
    expect(
      calculateFormalKitPercent(
        createProjectSupplies({ threads: [unbought], specialty: [unbought] }),
      ),
    ).toBe(67);
    expect(
      calculateFormalKitPercent(createProjectSupplies({ beads: [bought], specialty: [bought] })),
    ).toBe(100);
  });
});
