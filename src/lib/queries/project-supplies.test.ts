import { describe, expect, it, vi, beforeEach } from "vitest";
import { createMockPrisma, createSupplyRollup, mockProjectSupplyGroups } from "@/__tests__/mocks";

const mockPrisma = createMockPrisma();
vi.mock("@/lib/db", () => ({
  prisma: mockPrisma,
}));

type Row = { projectId: string; quantityRequired: number | null; quantityAcquired: number };

/**
 * Every expectation here is derived from `createSupplyRollup`, which states the rule as the JS
 * pass wrote it. A rollup that disagrees with the old behaviour fails, rather than agreeing with
 * a hand-typed number that was itself read off the new code.
 */
const referenceRollup = createSupplyRollup;

/** Feeds one fixture per junction into the six reads the helper makes. */
function mockJunctions(rows: { threads?: Row[]; beads?: Row[]; specialty?: Row[] }) {
  const all = [...(rows.threads ?? []), ...(rows.beads ?? []), ...(rows.specialty ?? [])];
  const forProject = (junction: Row[] | undefined, projectId: string) =>
    (junction ?? []).filter((r) => r.projectId === projectId);

  mockProjectSupplyGroups(
    mockPrisma,
    [...new Set(all.map((r) => r.projectId))].map((projectId) => ({
      projectId,
      threads: forProject(rows.threads, projectId),
      beads: forProject(rows.beads, projectId),
      specialty: forProject(rows.specialty, projectId),
    })),
  );
}

describe("summariseProjectSupplies", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("reproduces the JS pass for a mix of unstarted, partial and fulfilled rows", async () => {
    const threads: Row[] = [
      { projectId: "p1", quantityRequired: 3, quantityAcquired: 0 },
      { projectId: "p1", quantityRequired: 2, quantityAcquired: 1 },
      { projectId: "p1", quantityRequired: 4, quantityAcquired: 4 },
    ];
    mockJunctions({ threads });

    const { summariseProjectSupplies } = await import("./project-supplies");
    const result = await summariseProjectSupplies({ userId: "user-1" });

    expect(result.get("p1")?.threads).toEqual(referenceRollup(threads));
  });

  it("caps an over-acquired row at what it required, as Math.min did", async () => {
    // A bare ratio would say 3.5 here; one line is never more than one line.
    const threads: Row[] = [{ projectId: "p1", quantityRequired: 2, quantityAcquired: 7 }];
    mockJunctions({ threads });

    const { summariseProjectSupplies } = await import("./project-supplies");
    const result = await summariseProjectSupplies({ userId: "user-1" });

    expect(result.get("p1")?.threads.inHand).toBe(1);
    expect(result.get("p1")?.threads).toEqual(referenceRollup(threads));
  });

  it("counts a part-bought line in proportion, whatever other lines share its need", async () => {
    // Two lines needing 4 come back as one group: 1/4 + 3/4 = 1. With 1/3 and the full line: 2 1/3.
    const threads: Row[] = [
      { projectId: "p1", quantityRequired: 4, quantityAcquired: 1 },
      { projectId: "p1", quantityRequired: 4, quantityAcquired: 3 },
      { projectId: "p1", quantityRequired: 3, quantityAcquired: 1 },
      { projectId: "p1", quantityRequired: 30, quantityAcquired: 30 },
    ];
    mockJunctions({ threads });

    const { summariseProjectSupplies } = await import("./project-supplies");
    const result = await summariseProjectSupplies({ userId: "user-1" });

    expect(result.get("p1")?.threads.count).toBe(4);
    expect(result.get("p1")?.threads.inHand).toBeCloseTo(7 / 3, 10);
  });

  it("caps per row, not against the project total", async () => {
    // One row over-acquired, one untouched: the surplus must not cover the shortfall.
    const threads: Row[] = [
      { projectId: "p1", quantityRequired: 2, quantityAcquired: 9 },
      { projectId: "p1", quantityRequired: 5, quantityAcquired: 0 },
    ];
    mockJunctions({ threads });

    const { summariseProjectSupplies } = await import("./project-supplies");
    const result = await summariseProjectSupplies({ userId: "user-1" });

    expect(result.get("p1")?.threads).toEqual(referenceRollup(threads));
    expect(result.get("p1")?.threads.inHand).toBe(1);
    expect(result.get("p1")?.threads.allFulfilled).toBe(false);
  });

  it("reports allFulfilled only when no row is short", async () => {
    const fulfilled: Row[] = [
      { projectId: "p1", quantityRequired: 1, quantityAcquired: 1 },
      { projectId: "p1", quantityRequired: 2, quantityAcquired: 5 },
    ];
    mockJunctions({ threads: fulfilled });

    const { summariseProjectSupplies } = await import("./project-supplies");
    const result = await summariseProjectSupplies({ userId: "user-1" });

    expect(result.get("p1")?.threads.allFulfilled).toBe(true);
    expect(result.get("p1")?.threads).toEqual(referenceRollup(fulfilled));
  });

  it("reports anyAcquired from the largest single row, not from a total", async () => {
    const threads: Row[] = [
      { projectId: "p1", quantityRequired: 4, quantityAcquired: 0 },
      { projectId: "p1", quantityRequired: 4, quantityAcquired: 1 },
    ];
    mockJunctions({ threads });

    const { summariseProjectSupplies } = await import("./project-supplies");
    const result = await summariseProjectSupplies({ userId: "user-1" });

    expect(result.get("p1")?.threads.anyAcquired).toBe(true);
    expect(result.get("p1")?.threads).toEqual(referenceRollup(threads));
  });

  it("reports anyAcquired false when nothing has been gathered", async () => {
    const threads: Row[] = [
      { projectId: "p1", quantityRequired: 4, quantityAcquired: 0 },
      { projectId: "p1", quantityRequired: 2, quantityAcquired: 0 },
    ];
    mockJunctions({ threads });

    const { summariseProjectSupplies } = await import("./project-supplies");
    const result = await summariseProjectSupplies({ userId: "user-1" });

    expect(result.get("p1")?.threads).toEqual(referenceRollup(threads));
    expect(result.get("p1")?.threads.anyAcquired).toBe(false);
  });

  it("keeps the three junctions apart, per project", async () => {
    const threads: Row[] = [
      { projectId: "p1", quantityRequired: 3, quantityAcquired: 3 },
      { projectId: "p2", quantityRequired: 1, quantityAcquired: 0 },
    ];
    const beads: Row[] = [{ projectId: "p1", quantityRequired: 2, quantityAcquired: 1 }];
    const specialty: Row[] = [{ projectId: "p2", quantityRequired: 4, quantityAcquired: 4 }];
    mockJunctions({ threads, beads, specialty });

    const { summariseProjectSupplies } = await import("./project-supplies");
    const result = await summariseProjectSupplies({ userId: "user-1" });

    expect(result.get("p1")).toEqual({
      threads: referenceRollup(threads.filter((r) => r.projectId === "p1")),
      beads: referenceRollup(beads),
      specialty: referenceRollup([]),
    });
    expect(result.get("p2")).toEqual({
      threads: referenceRollup(threads.filter((r) => r.projectId === "p2")),
      beads: referenceRollup([]),
      specialty: referenceRollup(specialty),
    });
  });

  describe("a thread line whose need is unknown (THR-011)", () => {
    it("counts it as unknown and still to buy when every known row is fully acquired", async () => {
      const threads: Row[] = [
        { projectId: "p1", quantityRequired: 3, quantityAcquired: 3 },
        { projectId: "p1", quantityRequired: null, quantityAcquired: 0 },
      ];
      mockJunctions({ threads });

      const { summariseProjectSupplies } = await import("./project-supplies");
      const result = await summariseProjectSupplies({ userId: "user-1" });

      expect(result.get("p1")?.threads).toEqual({
        count: 2,
        inHand: 1,
        unknown: 1,
        allFulfilled: false,
        anyAcquired: true,
      });
      expect(result.get("p1")?.threads).toEqual(referenceRollup(threads));
    });

    it("stays unfulfilled even when skeins have been bought against it", async () => {
      // `acquired >= null` is true in JS — the trap that would read this line as in hand.
      const threads: Row[] = [{ projectId: "p1", quantityRequired: null, quantityAcquired: 4 }];
      mockJunctions({ threads });

      const { summariseProjectSupplies } = await import("./project-supplies");
      const result = await summariseProjectSupplies({ userId: "user-1" });

      expect(result.get("p1")?.threads).toEqual({
        count: 1,
        inHand: 0,
        unknown: 1,
        allFulfilled: false,
        anyAcquired: true,
      });
      expect(result.get("p1")?.threads).toEqual(referenceRollup(threads));
    });

    it("reports no unknown lines for beads and specialty", async () => {
      const beads: Row[] = [{ projectId: "p1", quantityRequired: 2, quantityAcquired: 2 }];
      const specialty: Row[] = [{ projectId: "p1", quantityRequired: 1, quantityAcquired: 0 }];
      mockJunctions({ beads, specialty });

      const { summariseProjectSupplies } = await import("./project-supplies");
      const result = await summariseProjectSupplies({ userId: "user-1" });

      expect(result.get("p1")?.beads.unknown).toBe(0);
      expect(result.get("p1")?.specialty.unknown).toBe(0);
      expect(result.get("p1")?.threads).toEqual(referenceRollup([]));
    });

    it("finds them by counting the need column beside every row on each totals read", async () => {
      mockJunctions({});

      const { summariseProjectSupplies } = await import("./project-supplies");
      await summariseProjectSupplies({ userId: "user-1" });

      // COUNT(column) skips nulls, so the gap between the two counts is the unknown lines. All
      // three junctions ask it, so there is one code path, not a thread-only special case.
      for (const junction of [
        mockPrisma.projectThread,
        mockPrisma.projectBead,
        mockPrisma.projectSpecialty,
      ]) {
        const [totalsCall] = junction.groupBy.mock.calls;
        expect(totalsCall[0]._count).toEqual({ _all: true, quantityRequired: true });
      }
    });
  });

  it("leaves a project with no supply rows out of the map entirely", async () => {
    mockJunctions({ threads: [{ projectId: "p1", quantityRequired: 1, quantityAcquired: 0 }] });

    const { summariseProjectSupplies } = await import("./project-supplies");
    const result = await summariseProjectSupplies({ userId: "user-1" });

    expect(result.has("p2")).toBe(false);
  });

  it("KIT-009: leaves nothing in hand, not a rounding crumb, when every line is only so far", async () => {
    // 1/10 + 2/10 is not quite 3/10, and a crumb either side of zero would read as 1% kitted.
    const threads: Row[] = [
      { projectId: "p1", quantityRequired: 10, quantityAcquired: 1 },
      { projectId: "p1", quantityRequired: 10, quantityAcquired: 2 },
    ];
    mockJunctions({ threads });
    mockPrisma.projectThread.findMany.mockResolvedValue(
      threads.map((row) => ({
        ...row,
        stitchCount: 0,
        isNeedOverridden: false,
        parts: [{ stitchCount: 420 }, { stitchCount: null }],
        project: { partsExpected: null, _count: { parts: 2 } },
      })),
    );

    const { summariseProjectSupplies } = await import("./project-supplies");
    const result = await summariseProjectSupplies({ userId: "user-1" });

    expect(result.get("p1")?.threads).toEqual({
      count: 2,
      inHand: 0,
      unknown: 0,
      allFulfilled: false,
      anyAcquired: true,
    });
  });

  describe("security", () => {
    it("scopes the read for so-far lines to the caller's projects", async () => {
      mockJunctions({});

      const { summariseProjectSupplies } = await import("./project-supplies");
      await summariseProjectSupplies({ userId: "user-1" });

      expect(mockPrisma.projectThread.findMany).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({
          where: expect.objectContaining({ project: { userId: "user-1" } }),
        }),
      );
    });

    it("scopes all six reads to the caller's projects", async () => {
      mockJunctions({});

      const { summariseProjectSupplies } = await import("./project-supplies");
      await summariseProjectSupplies({ userId: "user-1" });

      for (const junction of [
        mockPrisma.projectThread.groupBy,
        mockPrisma.projectBead.groupBy,
        mockPrisma.projectSpecialty.groupBy,
      ]) {
        expect(junction).toHaveBeenCalledTimes(2);
        for (const call of junction.mock.calls) {
          expect(call[0].where).toMatchObject({ project: { userId: "user-1" } });
        }
      }
    });

    it("carries the caller's status filter into every read", async () => {
      mockJunctions({});

      const { summariseProjectSupplies } = await import("./project-supplies");
      await summariseProjectSupplies({ userId: "user-1", status: { in: ["UNSTARTED"] } });

      for (const junction of [
        mockPrisma.projectThread.groupBy,
        mockPrisma.projectBead.groupBy,
        mockPrisma.projectSpecialty.groupBy,
      ]) {
        expect(junction).toHaveBeenCalledTimes(2);
        for (const call of junction.mock.calls) {
          expect(call[0].where).toMatchObject({
            project: { userId: "user-1", status: { in: ["UNSTARTED"] } },
          });
        }
      }
    });
  });

  describe("the shortfall read", () => {
    it("compares each junction's own two columns, not a fixed number", async () => {
      mockJunctions({});

      const { summariseProjectSupplies } = await import("./project-supplies");
      await summariseProjectSupplies({ userId: "user-1" });

      // All three, not just threads: the mock derives the shortfall group from the rows it was
      // given, so it would answer a clause naming the wrong column — or the wrong operator —
      // exactly as it answers the right one, and nothing else in the suite would notice.
      for (const junction of [
        mockPrisma.projectThread,
        mockPrisma.projectBead,
        mockPrisma.projectSpecialty,
      ]) {
        const [, shortfallCall] = junction.groupBy.mock.calls;
        expect(shortfallCall[0].where.quantityAcquired).toEqual({
          lt: junction.fields.quantityRequired,
        });
        // A line's share is acquired ÷ its own need, so lines may only be summed with equal needs.
        expect(shortfallCall[0].by).toEqual(["projectId", "quantityRequired"]);
      }
    });
  });
});

describe("totalSupplyRollup", () => {
  it("adds the three junctions into the one figure the kitting rule uses", async () => {
    const threads: Row[] = [{ projectId: "p1", quantityRequired: 3, quantityAcquired: 9 }];
    const beads: Row[] = [{ projectId: "p1", quantityRequired: 2, quantityAcquired: 1 }];
    const specialty: Row[] = [{ projectId: "p1", quantityRequired: 4, quantityAcquired: 0 }];

    const { totalSupplyRollup } = await import("./project-supplies");
    const combined = totalSupplyRollup({
      threads: referenceRollup(threads),
      beads: referenceRollup(beads),
      specialty: referenceRollup(specialty),
    });

    expect(combined).toEqual(referenceRollup([...threads, ...beads, ...specialty]));
  });

  it("carries the unknown lines through, so the whole kit is not fulfilled", async () => {
    const threads: Row[] = [
      { projectId: "p1", quantityRequired: 2, quantityAcquired: 2 },
      { projectId: "p1", quantityRequired: null, quantityAcquired: 0 },
    ];
    const beads: Row[] = [{ projectId: "p1", quantityRequired: 1, quantityAcquired: 1 }];

    const { totalSupplyRollup } = await import("./project-supplies");
    const combined = totalSupplyRollup({
      threads: referenceRollup(threads),
      beads: referenceRollup(beads),
      specialty: referenceRollup([]),
    });

    expect(combined.unknown).toBe(1);
    expect(combined.allFulfilled).toBe(false);
    expect(combined).toEqual(referenceRollup([...threads, ...beads]));
  });

  it("is empty for a project with nothing recorded", async () => {
    const { totalSupplyRollup, EMPTY_PROJECT_SUPPLIES } = await import("./project-supplies");

    expect(totalSupplyRollup(EMPTY_PROJECT_SUPPLIES)).toEqual(referenceRollup([]));
  });
});
