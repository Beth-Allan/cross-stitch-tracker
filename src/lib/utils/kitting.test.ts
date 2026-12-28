import { describe, expect, it } from "vitest";
import { createProjectSupplies, createSupplyRollup } from "@/__tests__/mocks";
import {
  calculateFormalKitPercent,
  calculateKittingPercent,
  canKitUpFirst,
  isStillToBuy,
} from "./kitting";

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

describe("canKitUpFirst", () => {
  const bought = { quantityRequired: 2, quantityAcquired: 2 };
  const short = { quantityRequired: 2, quantityAcquired: 1 };
  const none = { threads: [], beads: [], specialty: [] };
  const base = { status: "KITTING", isFormalKit: false, hasFabric: true } as const;

  it.each([
    ["a thread is short", { supplies: { ...none, threads: [bought, short] } }],
    ["a bead is short", { supplies: { ...none, threads: [bought], beads: [short] } }],
    ["a specialty item is short", { supplies: { ...none, threads: [bought], specialty: [short] } }],
    ["only the fabric is missing", { hasFabric: false, supplies: { ...none, threads: [bought] } }],
    ["nothing is listed", { supplies: none }],
    [
      "a need is unknown",
      { supplies: { ...none, threads: [{ quantityRequired: null, quantityAcquired: 5 }] } },
    ],
    ["a formal kit's bead is short", { isFormalKit: true, supplies: { ...none, beads: [short] } }],
  ])("is true while %s", (_case, project) => {
    expect(canKitUpFirst({ ...base, ...project })).toBe(true);
  });

  it.each([
    ["everything listed and the fabric are in hand", {}],
    ["it is a formal kit with no fabric recorded", { isFormalKit: true, hasFabric: false }],
  ])("is false once %s", (_case, project) => {
    const supplies = { ...none, threads: [bought] };
    expect(canKitUpFirst({ ...base, supplies, ...project })).toBe(false);
  });

  it.each([
    ["UNSTARTED", true],
    ["KITTING", true],
    ["KITTED", true],
    ["IN_PROGRESS", true],
    ["ON_HOLD", true],
    ["FINISHED", false],
    ["FFO", false],
  ] as const)("on a %s project missing something is %s", (status, expected) => {
    const supplies = { ...none, threads: [short] };
    expect(canKitUpFirst({ ...base, status, supplies })).toBe(expected);
  });

  it("gives the same answer from a project's rolled-up figures", () => {
    const from = (threads: (typeof bought)[]) => ({
      ...base,
      supplies: createProjectSupplies({ threads }),
    });
    expect(canKitUpFirst(from([bought, short]))).toBe(true);
    expect(canKitUpFirst(from([bought]))).toBe(false);
    expect(canKitUpFirst(from([]))).toBe(true);
  });
});
