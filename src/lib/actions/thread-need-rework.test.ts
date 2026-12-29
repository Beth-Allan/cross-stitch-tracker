import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  createMockPrisma,
  createMockProjectForNeeds,
  createMockThreadLine,
} from "@/__tests__/mocks";
import type { Prisma } from "@/generated/prisma/client";
import { reworkCalculatedNeeds, reworkLineNeeds } from "./thread-need-rework";

/** A count of its own, or one typed for a part */
const HAS_STITCHES = {
  OR: [{ stitchCount: { gt: 0 } }, { parts: { some: { stitchCount: { not: null } } } }],
};

const mockPrisma = createMockPrisma();
const tx = mockPrisma as unknown as Prisma.TransactionClient;

const LINE = createMockProjectForNeeds().projectThreads[0];

describe("reworkCalculatedNeeds", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("works a calculated line out at the linked fabric's count", async () => {
    mockPrisma.project.findUnique.mockResolvedValueOnce(
      createMockProjectForNeeds({ fabric: { count: 18 } }),
    );

    await reworkCalculatedNeeds(tx, "proj-1");

    expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["pt-1"] } },
      data: { quantityRequired: 10 },
    });
  });

  it("works a line out at the default count when no fabric is linked", async () => {
    mockPrisma.project.findUnique.mockResolvedValueOnce(
      createMockProjectForNeeds({ projectThreads: [{ ...LINE, quantityRequired: 10 }] }),
    );

    await reworkCalculatedNeeds(tx, "proj-1");

    expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["pt-1"] } },
      data: { quantityRequired: 13 },
    });
  });

  it("works a line out at the project's own count when no fabric is linked", async () => {
    mockPrisma.project.findUnique.mockResolvedValueOnce(
      createMockProjectForNeeds({ plannedFabricCount: 18 }),
    );

    await reworkCalculatedNeeds(tx, "proj-1");

    const query = mockPrisma.project.findUnique.mock.calls[0][0];
    expect(query.select).toMatchObject({ plannedFabricCount: true });
    expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["pt-1"] } },
      data: { quantityRequired: 10 },
    });
  });

  it("works a line out at a linked fabric's count over the project's own (D-113)", async () => {
    // 20,000 × 2 × 1.2 / (28 × 273) = 6.28… → 7; at the project's own 18 it would be 10
    mockPrisma.project.findUnique.mockResolvedValueOnce(
      createMockProjectForNeeds({ plannedFabricCount: 18, fabric: { count: 28 } }),
    );

    await reworkCalculatedNeeds(tx, "proj-1");

    expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["pt-1"] } },
      data: { quantityRequired: 7 },
    });
  });

  it("reads the project's own strands, over-count and waste", async () => {
    // 20,000 stitches × 3 strands × 1.5 waste / ((28 / 2) × 273 usable inches) = 23.55…
    mockPrisma.project.findUnique.mockResolvedValueOnce(
      createMockProjectForNeeds({
        strandCount: 3,
        overCount: 2,
        wastePercent: 50,
        fabric: { count: 28 },
      }),
    );

    await reworkCalculatedNeeds(tx, "proj-1");

    expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["pt-1"] } },
      data: { quantityRequired: 24 },
    });
  });

  it("reads only lines with a stitch count that are not marked as typed", async () => {
    mockPrisma.project.findUnique.mockResolvedValueOnce(createMockProjectForNeeds());

    await reworkCalculatedNeeds(tx, "proj-1");

    const query = mockPrisma.project.findUnique.mock.calls[0][0];
    expect(query.where).toEqual({ id: "proj-1" });
    expect(query.select.projectThreads.where).toEqual({
      isNeedOverridden: false,
      ...HAS_STITCHES,
    });
  });

  it("writes nothing for a line already on its figure", async () => {
    mockPrisma.project.findUnique.mockResolvedValueOnce(createMockProjectForNeeds());

    await reworkCalculatedNeeds(tx, "proj-1");

    expect(mockPrisma.projectThread.updateMany).not.toHaveBeenCalled();
  });

  it("leaves a line the calculator cannot read as it is, never turning it unknown", async () => {
    mockPrisma.project.findUnique.mockResolvedValueOnce(
      createMockProjectForNeeds({
        fabric: { count: 18 },
        projectThreads: [
          {
            ...LINE,
            quantityRequired: 4,
            thread: { line: createMockThreadLine({ skeinLengthMm: null }) },
          },
        ],
      }),
    );

    await reworkCalculatedNeeds(tx, "proj-1");

    expect(mockPrisma.projectThread.updateMany).not.toHaveBeenCalled();
  });

  it("writes lines reaching the same figure together, one write per figure", async () => {
    mockPrisma.project.findUnique.mockResolvedValueOnce(
      createMockProjectForNeeds({
        fabric: { count: 18 },
        projectThreads: [
          LINE,
          { ...LINE, id: "pt-2" },
          { ...LINE, id: "pt-3", stitchCount: 40000, quantityRequired: 26 },
        ],
      }),
    );

    await reworkCalculatedNeeds(tx, "proj-1");

    expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledTimes(2);
    expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["pt-1", "pt-2"] } },
      data: { quantityRequired: 10 },
    });
    expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["pt-3"] } },
      data: { quantityRequired: 20 },
    });
  });

  it("does nothing for a project that is not there", async () => {
    mockPrisma.project.findUnique.mockResolvedValueOnce(null);

    await reworkCalculatedNeeds(tx, "gone");

    expect(mockPrisma.projectThread.updateMany).not.toHaveBeenCalled();
  });
});

describe("reworkLineNeeds", () => {
  /** Kreinik ribbon as Beth might set it up: 10 m, used whole, 15-inch cuts = 26 × 12 = 312 usable inches. */
  const RIBBON = createMockThreadLine({
    id: "line-ribbon",
    name: "Ribbon",
    skeinLengthMm: 10000,
    strandStructure: "USED_WHOLE",
    cutLengthInches: 15,
  });
  const DEFAULT_PROJECT = {
    strandCount: 2,
    overCount: 1,
    wastePercent: 20,
    plannedFabricCount: null,
    fabric: null,
  };
  const row = (overrides: Record<string, unknown> = {}) => ({
    id: "pt-1",
    stitchCount: 5000,
    quantityRequired: null as number | null,
    project: DEFAULT_PROJECT,
    thread: { line: RIBBON },
    ...overrides,
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("reads only the changed lines' rows with a stitch count that are not marked as typed", async () => {
    mockPrisma.projectThread.findMany.mockResolvedValueOnce([]);

    await reworkLineNeeds(tx, ["line-ribbon", "line-4"]);

    const query = mockPrisma.projectThread.findMany.mock.calls[0][0];
    expect(query.where).toEqual({
      isNeedOverridden: false,
      ...HAS_STITCHES,
      thread: { lineId: { in: ["line-ribbon", "line-4"] } },
    });
  });

  it("works each row out at its own project's fabric and settings", async () => {
    // 5,000 × 6 (used whole) × 1.2 / (14 × 312) = 8.24… → 9; at 18-count, / (18 × 312) = 6.41… → 7
    mockPrisma.projectThread.findMany.mockResolvedValueOnce([
      row(),
      row({ id: "pt-2", project: { ...DEFAULT_PROJECT, fabric: { count: 18 } } }),
    ]);

    await reworkLineNeeds(tx, ["line-ribbon"]);

    expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["pt-1"] } },
      data: { quantityRequired: 9 },
    });
    expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["pt-2"] } },
      data: { quantityRequired: 7 },
    });
  });

  it("works a row out at its project's own count when that project has no fabric", async () => {
    // 5,000 × 6 × 1.2 / (18 × 312) = 6.41… → 7
    mockPrisma.projectThread.findMany.mockResolvedValueOnce([
      row({ project: { ...DEFAULT_PROJECT, plannedFabricCount: 18 } }),
    ]);

    await reworkLineNeeds(tx, ["line-ribbon"]);

    const query = mockPrisma.projectThread.findMany.mock.calls[0][0];
    expect(query.select.project.select).toMatchObject({ plannedFabricCount: true });
    expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["pt-1"] } },
      data: { quantityRequired: 7 },
    });
  });

  it("turns a figure back to Unknown when the line no longer has a length", async () => {
    mockPrisma.projectThread.findMany.mockResolvedValueOnce([
      row({ quantityRequired: 9, thread: { line: { ...RIBBON, skeinLengthMm: null } } }),
    ]);

    await reworkLineNeeds(tx, ["line-ribbon"]);

    expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["pt-1"] } },
      data: { quantityRequired: null },
    });
  });

  it("lets rows reaching the same figure share one write, and skips one already on it", async () => {
    mockPrisma.projectThread.findMany.mockResolvedValueOnce([
      row(),
      row({ id: "pt-2" }),
      row({ id: "pt-3", quantityRequired: 9 }),
    ]);

    await reworkLineNeeds(tx, ["line-ribbon"]);

    expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledTimes(1);
    expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["pt-1", "pt-2"] } },
      data: { quantityRequired: 9 },
    });
  });

  it("reads nothing when no line changed", async () => {
    await reworkLineNeeds(tx, []);

    expect(mockPrisma.projectThread.findMany).not.toHaveBeenCalled();
  });
});
