import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  createMockPrisma,
  createMockProjectForNeeds,
  createNeedsReworkTx,
  expectReworkAfter,
  mockProjectSupplyGroups,
  mockTransaction,
  unvalidatedPayload,
  NO_PARTS,
} from "@/__tests__/mocks";

// Mock auth - default to authenticated
const mockAuth = vi.fn();
vi.mock("@/lib/auth", () => ({
  auth: mockAuth,
}));

const mockPrisma = createMockPrisma();
vi.mock("@/lib/db", () => ({
  prisma: mockPrisma,
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

type SupplyRow = { quantityRequired: number | null; quantityAcquired: number };

type WhatsNextFixture = {
  project: {
    id: string;
    projectThreads: SupplyRow[];
    projectBeads: SupplyRow[];
    projectSpecialty: SupplyRow[];
  } & Record<string, unknown>;
} & Record<string, unknown>;

/**
 * Splits a What's Next fixture across the two reads the action now makes: the chart rows, which
 * no longer carry the junction rows, and the per-project supply groups derived from those same
 * rows. Fixtures stay written as the supplies a project has.
 */
function mockWhatsNextCharts(charts: WhatsNextFixture[]) {
  mockPrisma.chart.findMany.mockResolvedValue(
    charts.map(({ project, ...chart }) => {
      const row: Partial<typeof project> = { ...NO_PARTS, ...project };
      delete row.projectThreads;
      delete row.projectBeads;
      delete row.projectSpecialty;
      return { ...chart, project: row };
    }),
  );

  mockProjectSupplyGroups(
    mockPrisma,
    charts.map((c) => ({
      projectId: c.project.id,
      threads: c.project.projectThreads,
      beads: c.project.projectBeads,
      specialty: c.project.projectSpecialty,
    })),
  );
}

describe("pattern-dive-actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue({
      user: { id: "user-1", name: "Test", email: "test@test.com" },
    });
  });

  describe("getWhatsNextProjects", () => {
    it("rejects unauthenticated calls", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { getWhatsNextProjects } = await import("./pattern-dive-actions");
      await expect(getWhatsNextProjects()).rejects.toThrow("Unauthorized");
    });

    describe("which projects it lists", () => {
      const inHand = { quantityRequired: 1, quantityAcquired: 1 };
      const toBuy = { quantityRequired: 1, quantityAcquired: 0 };

      function chartWith(name: string, project: Record<string, unknown>): WhatsNextFixture {
        return {
          id: name,
          name,
          coverThumbnailUrl: null,
          stitchCount: 5000,
          dateAdded: new Date("2026-01-01"),
          designer: null,
          project: {
            id: `project-${name}`,
            status: "UNSTARTED",
            wantToStartNext: false,
            fabric: { id: "f1" },
            projectThreads: [],
            projectBeads: [],
            projectSpecialty: [],
            ...project,
          },
        };
      }

      async function listedNames() {
        const { getWhatsNextProjects } = await import("./pattern-dive-actions");
        return (await getWhatsNextProjects()).map((p) => p.chartName);
      }

      it("asks for UNSTARTED, KITTING and KITTED projects of the signed-in user", async () => {
        mockWhatsNextCharts([]);

        await listedNames();

        expect(mockPrisma.chart.findMany).toHaveBeenCalledWith(
          expect.objectContaining({
            where: {
              project: {
                userId: "user-1",
                OR: [
                  { status: { in: ["UNSTARTED", "KITTING", "KITTED"] } },
                  { kitUpFirst: true, status: { notIn: ["FINISHED", "FFO"] } },
                ],
              },
            },
          }),
        );
      });

      it("lists starred projects however little is kitted, then those at least 90% kitted", async () => {
        mockWhatsNextCharts([
          // Nine threads and the fabric: 9 of 10 items in hand is 90%
          chartWith("At 90", { projectThreads: [...Array(8).fill(inHand), toBuy] }),
          chartWith("At 100", { status: "KITTING", projectThreads: [inHand] }),
          chartWith("Starred at 0", { status: "KITTING", wantToStartNext: true }),
        ]);

        expect(await listedNames()).toEqual(["Starred at 0", "At 100", "At 90"]);
      });

      it("leaves off an unstarred project below 90%, whatever its status", async () => {
        mockWhatsNextCharts([
          // Eight threads and the fabric: 8 of 9 items in hand is 89%
          chartWith("At 89", { projectThreads: [...Array(7).fill(inHand), toBuy] }),
          chartWith("Ready, nothing recorded", { status: "KITTED" }),
        ]);

        expect(await listedNames()).toEqual([]);
      });

      it("lists a chart marked to kit up first on its own list, unless it is starred or 90% kitted", async () => {
        const marked = (name: string, project: Record<string, unknown>) =>
          chartWith(name, { kitUpFirst: true, projectThreads: [inHand, toBuy], ...project });
        mockWhatsNextCharts([
          marked("Half kitted", {}),
          marked("Starred too", { wantToStartNext: true }),
          // Nine threads and the fabric: 9 of 10 items in hand is 90%
          marked("At 90", { projectThreads: [...Array(8).fill(inHand), toBuy] }),
          marked("Stitching, once starred", {
            status: "IN_PROGRESS",
            wantToStartNext: true,
            projectThreads: [inHand, toBuy, toBuy, toBuy],
          }),
          marked("Stitching at 90", {
            status: "ON_HOLD",
            projectThreads: [...Array(8).fill(inHand), toBuy],
          }),
          marked("Stitching, all in hand", { status: "IN_PROGRESS", projectThreads: [inHand] }),
        ]);

        const { getWhatsNextProjects } = await import("./pattern-dive-actions");
        const listed = await getWhatsNextProjects();

        const namesOn = (list: string) =>
          listed.filter((p) => p.list === list).map((p) => p.chartName);
        expect(namesOn("start")).toEqual(["Starred too", "At 90"]);
        // Most kitted first: a star left from before stitching began does not count.
        expect(namesOn("kit")).toEqual([
          "Stitching at 90",
          "Half kitted",
          "Stitching, once starred",
        ]);
        expect(listed.filter((p) => p.wantToStartNext).map((p) => p.chartName)).toEqual([
          "Starred too",
        ]);
        expect(listed.every((p) => p.kitUpFirst && p.canKitUpFirst)).toBe(true);
      });
    });

    it("reads only the chart columns the list shows", async () => {
      mockWhatsNextCharts([]);

      const { getWhatsNextProjects } = await import("./pattern-dive-actions");
      await getWhatsNextProjects();

      const query = mockPrisma.chart.findMany.mock.calls[0][0];
      expect(query).not.toHaveProperty("include");
      expect(Object.keys(query.select).sort()).toEqual([
        "coverImageUrl",
        "coverThumbnailUrl",
        "dateAdded",
        "designer",
        "id",
        "isFormalKit",
        "name",
        "project",
        "stitchCount",
        "stitchesHigh",
        "stitchesWide",
      ]);
    });

    it("sorts wantToStartNext=true projects before others", async () => {
      mockWhatsNextCharts([
        {
          id: "c1",
          name: "Normal Chart",
          coverThumbnailUrl: null,
          stitchCount: 5000,
          dateAdded: new Date("2026-01-01"),
          designer: null,
          project: {
            id: "p1",
            status: "UNSTARTED",
            wantToStartNext: false,
            fabric: { id: "f1" },
            projectThreads: [{ quantityRequired: 1, quantityAcquired: 1 }],
            projectBeads: [],
            projectSpecialty: [],
          },
        },
        {
          id: "c2",
          name: "Priority Chart",
          coverThumbnailUrl: null,
          stitchCount: 3000,
          dateAdded: new Date("2026-02-01"),
          designer: null,
          project: {
            id: "p2",
            status: "KITTED",
            wantToStartNext: true,
            fabric: { id: "f1" },
            projectThreads: [],
            projectBeads: [],
            projectSpecialty: [],
          },
        },
      ]);

      const { getWhatsNextProjects } = await import("./pattern-dive-actions");
      const result = await getWhatsNextProjects();

      expect(result[0].chartName).toBe("Priority Chart");
      expect(result[0].wantToStartNext).toBe(true);
      expect(result[1].chartName).toBe("Normal Chart");
      expect(result[1].wantToStartNext).toBe(false);
    });

    it("within same wantToStartNext group, sorts by kitting % descending", async () => {
      mockWhatsNextCharts([
        {
          id: "c1",
          name: "Low Kitting",
          coverThumbnailUrl: null,
          stitchCount: 5000,
          dateAdded: new Date("2026-01-01"),
          designer: null,
          project: {
            id: "p1",
            status: "UNSTARTED",
            wantToStartNext: true,
            fabric: null,
            projectThreads: [{ quantityRequired: 5, quantityAcquired: 1 }],
            projectBeads: [],
            projectSpecialty: [],
          },
        },
        {
          id: "c2",
          name: "High Kitting",
          coverThumbnailUrl: null,
          stitchCount: 3000,
          dateAdded: new Date("2026-02-01"),
          designer: null,
          project: {
            id: "p2",
            status: "UNSTARTED",
            wantToStartNext: true,
            fabric: { id: "f1" },
            projectThreads: [{ quantityRequired: 5, quantityAcquired: 5 }],
            projectBeads: [],
            projectSpecialty: [],
          },
        },
      ]);

      const { getWhatsNextProjects } = await import("./pattern-dive-actions");
      const result = await getWhatsNextProjects();

      expect(result[0].chartName).toBe("High Kitting");
      expect(result[0].kittingPercent).toBeGreaterThan(result[1].kittingPercent);
    });

    it("within same kitting %, sorts by dateAdded ascending (oldest first)", async () => {
      mockWhatsNextCharts([
        {
          id: "c1",
          name: "Newer Chart",
          coverThumbnailUrl: null,
          stitchCount: 5000,
          dateAdded: new Date("2026-03-01"),
          designer: null,
          project: {
            id: "p1",
            status: "UNSTARTED",
            wantToStartNext: true,
            fabric: null,
            projectThreads: [],
            projectBeads: [],
            projectSpecialty: [],
          },
        },
        {
          id: "c2",
          name: "Older Chart",
          coverThumbnailUrl: null,
          stitchCount: 3000,
          dateAdded: new Date("2026-01-01"),
          designer: null,
          project: {
            id: "p2",
            status: "UNSTARTED",
            wantToStartNext: true,
            fabric: null,
            projectThreads: [],
            projectBeads: [],
            projectSpecialty: [],
          },
        },
      ]);

      const { getWhatsNextProjects } = await import("./pattern-dive-actions");
      const result = await getWhatsNextProjects();

      // Same kitting % (both have 0 supplies but 1 fabric required, 0 acquired)
      expect(result[0].chartName).toBe("Older Chart");
      expect(result[1].chartName).toBe("Newer Chart");
    });

    it("KIT-005: counts each supply line and the fabric once, a part-bought line in proportion", async () => {
      mockWhatsNextCharts([
        {
          id: "c1",
          name: "Partial Kit",
          coverThumbnailUrl: null,
          stitchCount: 10000,
          dateAdded: new Date("2026-01-01"),
          designer: null,
          project: {
            id: "p1",
            status: "UNSTARTED",
            wantToStartNext: true,
            fabric: { id: "f1" }, // fabric acquired = 1
            projectThreads: [
              { quantityRequired: 4, quantityAcquired: 3 }, // three quarters of a line
              { quantityRequired: 2, quantityAcquired: 5 }, // over-bought: one line, no more
            ],
            projectBeads: [{ quantityRequired: 1, quantityAcquired: 0 }],
            projectSpecialty: [],
          },
        },
      ]);

      const { getWhatsNextProjects } = await import("./pattern-dive-actions");
      const result = await getWhatsNextProjects();

      // Four items: 0.75 + 1 + 0 + the fabric = 2.75, and 2.75 / 4 = 68.75%.
      expect(result[0].kittingPercent).toBe(69);
    });

    it("KIT-005: a 30-skein colour weighs the same as the fabric", async () => {
      mockWhatsNextCharts([
        {
          id: "c1",
          name: "Fabric In Hand",
          coverThumbnailUrl: null,
          stitchCount: 10000,
          dateAdded: new Date("2026-01-01"),
          designer: null,
          project: {
            id: "p1",
            status: "UNSTARTED",
            wantToStartNext: true,
            fabric: { id: "f1" },
            projectThreads: [{ quantityRequired: 30, quantityAcquired: 0 }],
            projectBeads: [],
            projectSpecialty: [],
          },
        },
      ]);

      const { getWhatsNextProjects } = await import("./pattern-dive-actions");
      const result = await getWhatsNextProjects();

      expect(result[0].kittingPercent).toBe(50);
    });

    it("never rounds up to 100% with one line of 200 still to buy", async () => {
      mockWhatsNextCharts([
        {
          id: "c1",
          name: "One Short",
          coverThumbnailUrl: null,
          stitchCount: 10000,
          dateAdded: new Date("2026-01-01"),
          designer: null,
          project: {
            id: "p1",
            status: "UNSTARTED",
            wantToStartNext: true,
            fabric: { id: "f1" },
            projectThreads: [
              ...Array.from({ length: 198 }, () => ({ quantityRequired: 1, quantityAcquired: 1 })),
              { quantityRequired: 1, quantityAcquired: 0 },
            ],
            projectBeads: [],
            projectSpecialty: [],
          },
        },
      ]);

      const { getWhatsNextProjects } = await import("./pattern-dive-actions");
      const result = await getWhatsNextProjects();

      // 199 of 200 items is 99.5%.
      expect(result[0].kittingPercent).toBe(99);
    });

    it("counts fabric as 1 required item (1 acquired if linked, 0 if not)", async () => {
      mockWhatsNextCharts([
        {
          id: "c1",
          name: "No Fabric",
          coverThumbnailUrl: null,
          stitchCount: 5000,
          dateAdded: new Date("2026-01-01"),
          designer: null,
          project: {
            id: "p1",
            status: "UNSTARTED",
            wantToStartNext: true,
            fabric: null, // No fabric linked
            projectThreads: [{ quantityRequired: 2, quantityAcquired: 2 }],
            projectBeads: [],
            projectSpecialty: [],
          },
        },
        {
          id: "c2",
          name: "With Fabric",
          coverThumbnailUrl: null,
          stitchCount: 5000,
          dateAdded: new Date("2026-01-02"),
          designer: null,
          project: {
            id: "p2",
            status: "UNSTARTED",
            wantToStartNext: true,
            fabric: { id: "f1" }, // Fabric linked
            projectThreads: [{ quantityRequired: 2, quantityAcquired: 2 }],
            projectBeads: [],
            projectSpecialty: [],
          },
        },
      ]);

      const { getWhatsNextProjects } = await import("./pattern-dive-actions");
      const result = await getWhatsNextProjects();

      // One thread line and the fabric are two items; the thread alone is half.
      const noFabric = result.find((r) => r.chartName === "No Fabric")!;
      expect(noFabric.kittingPercent).toBe(50);

      const withFabric = result.find((r) => r.chartName === "With Fabric")!;
      expect(withFabric.kittingPercent).toBe(100);
    });

    it("KIT-007: a line whose need is unknown is one of the items and adds nothing", async () => {
      mockWhatsNextCharts([
        {
          id: "c1",
          name: "Unknown Line",
          coverThumbnailUrl: null,
          stitchCount: 5000,
          dateAdded: new Date("2026-01-01"),
          designer: null,
          project: {
            id: "p1",
            status: "KITTED",
            wantToStartNext: true,
            fabric: { id: "f1" },
            projectThreads: [
              { quantityRequired: 2, quantityAcquired: 2 },
              { quantityRequired: 6, quantityAcquired: 6 },
              { quantityRequired: null, quantityAcquired: 2 },
            ],
            projectBeads: [{ quantityRequired: 1, quantityAcquired: 1 }],
            projectSpecialty: [],
          },
        },
      ]);

      const { getWhatsNextProjects } = await import("./pattern-dive-actions");
      const result = await getWhatsNextProjects();

      // Four of five items: the skeins bought against the unknown line are not counted.
      expect(result[0].kittingPercent).toBe(80);
    });

    it("KIT-007: skeins bought against the only, unknown, line leave the fabric as half the kit", async () => {
      mockWhatsNextCharts([
        {
          id: "c1",
          name: "Only Unknown",
          coverThumbnailUrl: null,
          stitchCount: 5000,
          dateAdded: new Date("2026-01-01"),
          designer: null,
          project: {
            id: "p1",
            status: "UNSTARTED",
            wantToStartNext: true,
            fabric: { id: "f1" },
            projectThreads: [{ quantityRequired: null, quantityAcquired: 3 }],
            projectBeads: [],
            projectSpecialty: [],
          },
        },
      ]);

      const { getWhatsNextProjects } = await import("./pattern-dive-actions");
      const result = await getWhatsNextProjects();

      expect(result[0].kittingPercent).toBe(50);
    });

    it("KIT-007: an unknown line lowers a part-gathered kit's percentage", async () => {
      mockWhatsNextCharts([
        {
          id: "c1",
          name: "Part Gathered",
          coverThumbnailUrl: null,
          stitchCount: 5000,
          dateAdded: new Date("2026-01-01"),
          designer: null,
          project: {
            id: "p1",
            status: "UNSTARTED",
            wantToStartNext: true,
            fabric: null,
            projectThreads: [
              { quantityRequired: 3, quantityAcquired: 1 },
              { quantityRequired: null, quantityAcquired: 0 },
            ],
            projectBeads: [],
            projectSpecialty: [],
          },
        },
      ]);

      const { getWhatsNextProjects } = await import("./pattern-dive-actions");
      const result = await getWhatsNextProjects();

      // Three items (two threads and the fabric) with a third of one in hand: 1/9.
      expect(result[0].kittingPercent).toBe(11);
    });

    it("KIT-004: a project with no supplies recorded reads 0% kitted, not 100%", async () => {
      mockWhatsNextCharts([
        {
          id: "c1",
          name: "No Supplies",
          coverThumbnailUrl: null,
          stitchCount: 1000,
          dateAdded: new Date("2026-01-01"),
          designer: null,
          project: {
            id: "p1",
            status: "UNSTARTED",
            wantToStartNext: true,
            fabric: null,
            projectThreads: [],
            projectBeads: [],
            projectSpecialty: [],
          },
        },
      ]);

      const { getWhatsNextProjects } = await import("./pattern-dive-actions");
      const result = await getWhatsNextProjects();

      // KIT-004 (docs/domain/kitting-and-storage.md): "no kit list recorded" means not ready,
      // never "nothing left to gather".
      expect(result[0].kittingPercent).toBe(0);
    });

    it("KIT-008: a formal kit with nothing listed reads 100% and ranks above one still gathering", async () => {
      const chart = {
        coverThumbnailUrl: null,
        stitchCount: 1000,
        dateAdded: new Date("2026-01-01"),
        designer: null,
      };
      const project = {
        status: "UNSTARTED",
        wantToStartNext: true,
        projectThreads: [],
        projectBeads: [],
        projectSpecialty: [],
      };
      mockWhatsNextCharts([
        {
          ...chart,
          id: "c1",
          name: "Half Gathered",
          isFormalKit: false,
          project: {
            ...project,
            id: "p1",
            fabric: { id: "f1" },
            projectThreads: [{ quantityRequired: 3, quantityAcquired: 0 }],
          },
        },
        {
          ...chart,
          id: "c2",
          name: "Boxed Kit",
          isFormalKit: true,
          project: { ...project, id: "p2", fabric: null },
        },
      ]);

      const { getWhatsNextProjects } = await import("./pattern-dive-actions");
      const result = await getWhatsNextProjects();

      expect(result.map((p) => [p.chartName, p.kittingPercent])).toEqual([
        ["Boxed Kit", 100],
        ["Half Gathered", 50],
      ]);
      expect(mockPrisma.chart.findMany.mock.calls[0][0].select.isFormalKit).toBe(true);
    });

    it("returns 0% kitting for project with fabric but no supply items tracked", async () => {
      mockWhatsNextCharts([
        {
          id: "c1",
          name: "Fabric Only",
          coverThumbnailUrl: null,
          stitchCount: 1000,
          dateAdded: new Date("2026-01-01"),
          designer: null,
          project: {
            id: "p1",
            status: "KITTED",
            wantToStartNext: true,
            fabric: { id: "f1" },
            projectThreads: [],
            projectBeads: [],
            projectSpecialty: [],
          },
        },
      ]);

      const { getWhatsNextProjects } = await import("./pattern-dive-actions");
      const result = await getWhatsNextProjects();

      // KIT-004, second half: the right fabric alone does not make a project kittable.
      expect(result[0].kittingPercent).toBe(0);
    });

    it("returns correct WhatsNextProject shape", async () => {
      const dateAdded = new Date("2026-01-15");
      mockWhatsNextCharts([
        {
          id: "c1",
          name: "Shape Test",
          coverThumbnailUrl: "thumb.jpg",
          stitchCount: 8000,
          dateAdded,
          designer: { name: "Jane Doe" },
          project: {
            id: "p1",
            status: "KITTED",
            wantToStartNext: true,
            fabric: { id: "f1" },
            projectThreads: [{ quantityRequired: 3, quantityAcquired: 3 }],
            projectBeads: [],
            projectSpecialty: [],
          },
        },
      ]);

      const { getWhatsNextProjects } = await import("./pattern-dive-actions");
      const result = await getWhatsNextProjects();

      expect(result[0]).toEqual({
        chartId: "c1",
        chartName: "Shape Test",
        coverThumbnailUrl: "thumb.jpg",
        designerName: "Jane Doe",
        status: "KITTED",
        wantToStartNext: true,
        kitUpFirst: false,
        canKitUpFirst: false,
        list: "start",
        kittingPercent: 100,
        dateAdded,
        totalStitches: 8000,
        partsLine: null,
      });
    });
  });

  describe("a chart with no stitch count (SES-003)", () => {
    it("getWhatsNextProjects totals it as width × height", async () => {
      mockWhatsNextCharts([
        {
          id: "c1",
          name: "Uncounted",
          coverThumbnailUrl: null,
          stitchCount: 0,
          stitchesWide: 100,
          stitchesHigh: 80,
          dateAdded: new Date("2026-01-15"),
          designer: null,
          project: {
            ...NO_PARTS,
            id: "p1",
            status: "UNSTARTED",
            wantToStartNext: true,
            fabric: null,
            projectThreads: [],
            projectBeads: [],
            projectSpecialty: [],
          },
        },
      ]);

      const { getWhatsNextProjects } = await import("./pattern-dive-actions");
      const result = await getWhatsNextProjects();

      expect(result[0].totalStitches).toBe(8000);
    });

    it("getFabricRequirements totals it as width × height", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "Uncounted",
          coverThumbnailUrl: null,
          stitchCount: 0,
          stitchesWide: 100,
          stitchesHigh: 80,
          designer: null,
          project: { id: "p1", overCount: 1, fabric: null, ...NO_PARTS },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      expect(result[0].totalStitches).toBe(8000);
    });
  });

  describe("getFabricRequirements", () => {
    it("rejects unauthenticated calls", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { getFabricRequirements } = await import("./pattern-dive-actions");
      await expect(getFabricRequirements()).rejects.toThrow("Unauthorized");
    });

    it("returns all projects with stitchesWide > 0 and stitchesHigh > 0", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "Chart With Dims",
          coverThumbnailUrl: null,
          stitchCount: 5000,
          stitchesWide: 200,
          stitchesHigh: 300,
          designer: { name: "Designer A" },
          project: {
            id: "p1",
            overCount: 1,
            fabric: null,
          },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      expect(result).toHaveLength(1);
      expect(result[0].chartName).toBe("Chart With Dims");

      // Verify the query filters for positive dimensions
      expect(mockPrisma.chart.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            project: expect.objectContaining({ userId: "user-1" }),
            stitchesWide: { gt: 0 },
            stitchesHigh: { gt: 0 },
          }),
        }),
      );
    });

    it("calculates requiredWidth = stitchesWide / fabricCount + 6", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "14ct Chart",
          coverThumbnailUrl: null,
          stitchCount: 60000,
          stitchesWide: 200,
          stitchesHigh: 300,
          designer: null,
          project: {
            id: "p1",
            overCount: 1,
            fabric: {
              linkedProjects: [{ id: "on-it" }],
              id: "f1",
              name: "White Aida",
              count: 14,
              shortestEdgeInches: 18,
              longestEdgeInches: 24,
              brand: { name: "Zweigart" },
            },
          },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      // Width = 200/14 + 6 = 20.3 (rounded to 1 decimal)
      expect(result[0].requiredWidth).toBeCloseTo(20.3, 1);
      // Height = 300/14 + 6 = 27.4
      expect(result[0].requiredHeight).toBeCloseTo(27.4, 1);
    });

    it("returns null requiredWidth/Height when no fabric linked (fabricCount unknown)", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "No Fabric",
          coverThumbnailUrl: null,
          stitchCount: 5000,
          stitchesWide: 100,
          stitchesHigh: 150,
          designer: null,
          project: {
            id: "p1",
            overCount: 1,
            fabric: null,
          },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      expect(result[0].requiredWidth).toBeNull();
      expect(result[0].requiredHeight).toBeNull();
      expect(result[0].fabricCount).toBeNull();
    });

    it("populates assignedFabric when project has linked fabric", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "With Fabric",
          coverThumbnailUrl: null,
          stitchCount: 5000,
          stitchesWide: 100,
          stitchesHigh: 150,
          designer: null,
          project: {
            id: "p1",
            overCount: 1,
            fabric: {
              linkedProjects: [{ id: "on-it" }],
              id: "f1",
              name: "White Aida",
              count: 14,
              shortestEdgeInches: 18,
              longestEdgeInches: 24,
              brand: { name: "Zweigart" },
            },
          },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      expect(result[0].assignedFabric).toEqual({
        id: "f1",
        name: "White Aida",
        brandName: "Zweigart",
        count: 14,
        shortestEdgeInches: 18,
        longestEdgeInches: 24,
      });
    });

    it("lists matching unassigned fabrics with same count and sufficient size", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "Chart",
          coverThumbnailUrl: null,
          stitchCount: 60000,
          stitchesWide: 200,
          stitchesHigh: 300,
          designer: null,
          project: {
            id: "p1",
            overCount: 1,
            fabric: {
              linkedProjects: [{ id: "on-it" }],
              id: "f-assigned",
              name: "Assigned Fabric",
              count: 14,
              shortestEdgeInches: 25,
              longestEdgeInches: 30,
              brand: { name: "Zweigart" },
            },
          },
        },
      ]);
      // Unassigned fabrics
      mockPrisma.fabric.findMany.mockResolvedValue([
        {
          id: "f-match",
          name: "Big 14ct",
          count: 14,
          shortestEdgeInches: 22,
          longestEdgeInches: 30,
          brand: { name: "Zweigart" },
        },
        {
          id: "f-wrong-count",
          name: "16ct Fabric",
          count: 16,
          shortestEdgeInches: 30,
          longestEdgeInches: 40,
          brand: { name: "DMC" },
        },
      ]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      // Only 14ct fabric should match (same count)
      expect(result[0].matchingFabrics).toHaveLength(1);
      expect(result[0].matchingFabrics[0].id).toBe("f-match");
      expect(result[0].matchingFabrics[0].count).toBe(14);
    });

    it("returns projectId in each FabricRequirementRow", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "Chart With Dims",
          coverThumbnailUrl: null,
          stitchCount: 5000,
          stitchesWide: 200,
          stitchesHigh: 300,
          designer: { name: "Designer A" },
          project: {
            id: "project-abc",
            overCount: 1,
            fabric: null,
          },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      expect(result[0].projectId).toBe("project-abc");
    });

    it("carries the chart's formal-kit mark on each row (KIT-008)", async () => {
      const chart = {
        coverThumbnailUrl: null,
        stitchCount: 5000,
        stitchesWide: 200,
        stitchesHigh: 300,
        designer: null,
        project: { id: "p1", overCount: 1, fabric: null },
      };
      mockPrisma.chart.findMany.mockResolvedValue([
        { ...chart, id: "c1", name: "Boxed Kit", isFormalKit: true },
        { ...chart, id: "c2", name: "Pattern Only", isFormalKit: false },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      expect(result.map((r) => r.isFormalKit)).toEqual([true, false]);
    });

    it("excludes same-count fabrics that do not fit", async () => {
      // Required: 200/14+6 = 20.3" wide, 300/14+6 = 27.4" high
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "Chart",
          coverThumbnailUrl: null,
          stitchCount: 60000,
          stitchesWide: 200,
          stitchesHigh: 300,
          designer: null,
          project: {
            id: "p1",
            overCount: 1,
            fabric: {
              linkedProjects: [{ id: "on-it" }],
              id: "f-assigned",
              name: "Assigned",
              count: 14,
              shortestEdgeInches: 25,
              longestEdgeInches: 30,
              brand: { name: "Zweigart" },
            },
          },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([
        {
          id: "f1",
          name: "Big Enough",
          count: 14,
          shortestEdgeInches: 22, // >= 20.3 required width
          longestEdgeInches: 30, // >= 27.4 required height
          brand: { name: "Zweigart" },
        },
        {
          id: "f2",
          name: "Too Small",
          count: 14,
          shortestEdgeInches: 15, // < 20.3 in either orientation
          longestEdgeInches: 25, // < 27.4 in either orientation
          brand: { name: "Zweigart" },
        },
      ]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      expect(result[0].matchingFabrics.map((f) => f.id)).toEqual(["f1"]);
    });

    it("matches unassigned fabrics by computing required size per-fabric count (no assigned fabric)", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "Unassigned Chart",
          coverThumbnailUrl: null,
          stitchCount: 20000,
          stitchesWide: 200,
          stitchesHigh: 100,
          designer: null,
          project: {
            id: "p1",
            overCount: 1,
            fabric: null,
          },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([
        {
          id: "f-14ct-big",
          name: "14ct Big Aida",
          count: 14,
          shortestEdgeInches: 37,
          longestEdgeInches: 42,
          brand: { name: "Zweigart" },
        },
        {
          id: "f-18ct-small",
          name: "18ct Small Aida",
          count: 18,
          shortestEdgeInches: 10,
          longestEdgeInches: 10,
          brand: { name: "DMC" },
        },
      ]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      // 14ct: required 200/14+6=20.3" x 100/14+6=13.1" — 37x42 fits
      // 18ct: required 200/18+6=17.1" x 100/18+6=11.6" — 10x10 does not
      expect(result[0].matchingFabrics.map((f) => f.id)).toEqual(["f-14ct-big"]);
    });

    it("UAT scenario: 37x42 inch fabric matches project needing 16.7x8 inch fabric", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "UAT Chart",
          coverThumbnailUrl: null,
          stitchCount: 4200,
          stitchesWide: 150,
          stitchesHigh: 28,
          designer: null,
          project: {
            id: "p1",
            overCount: 1,
            fabric: null,
          },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([
        {
          id: "f-uat",
          name: "37x42 Aida",
          count: 14,
          shortestEdgeInches: 37,
          longestEdgeInches: 42,
          brand: { name: "Zweigart" },
        },
      ]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      // Required: 150/14+6=16.7" x 28/14+6=8.0" — 37x42 fits
      expect(result[0].matchingFabrics.map((f) => f.id)).toEqual(["f-uat"]);
    });

    it("excludes a non-fitting fabric when fabricCount is null", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "Wide Chart",
          coverThumbnailUrl: null,
          stitchCount: 30000,
          stitchesWide: 300,
          stitchesHigh: 100,
          designer: null,
          project: {
            id: "p1",
            overCount: 1,
            fabric: null,
          },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([
        {
          id: "f-partial",
          name: "15x25 Aida",
          count: 14,
          shortestEdgeInches: 15,
          longestEdgeInches: 25,
          brand: { name: "Zweigart" },
        },
      ]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      // Required: 300/14+6=27.4" x 100/14+6=13.1"
      // Fabric 15x25: 15 >= 13.1 but 25 < 27.4 — too short in either orientation
      expect(result[0].matchingFabrics).toHaveLength(0);
    });

    it("returns only fitting candidates when fabricCount is null", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "No Fabric Chart",
          coverThumbnailUrl: null,
          stitchCount: 30000,
          stitchesWide: 300,
          stitchesHigh: 100,
          designer: null,
          project: {
            id: "p1",
            overCount: 1,
            fabric: null,
          },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([
        {
          id: "f-fits",
          name: "Big Aida",
          count: 14,
          shortestEdgeInches: 30,
          longestEdgeInches: 40,
          brand: { name: "Zweigart" },
        },
        {
          id: "f-too-small",
          name: "Small Aida",
          count: 14,
          shortestEdgeInches: 10,
          longestEdgeInches: 15,
          brand: { name: "DMC" },
        },
      ]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      expect(result[0].matchingFabrics.map((f) => f.id)).toEqual(["f-fits"]);
    });

    it("when fabricCount is null, each candidate calculates dimensions using its own count", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "Null Fabric Chart",
          coverThumbnailUrl: null,
          stitchCount: 10000,
          stitchesWide: 140,
          stitchesHigh: 140,
          designer: null,
          project: {
            id: "p1",
            overCount: 1,
            fabric: null,
          },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([
        {
          id: "f-14ct",
          name: "14ct Aida",
          count: 14,
          shortestEdgeInches: 20,
          longestEdgeInches: 20,
          brand: { name: "Zweigart" },
        },
        {
          id: "f-28ct",
          name: "28ct Evenweave",
          count: 28,
          shortestEdgeInches: 12,
          longestEdgeInches: 12,
          brand: { name: "Zweigart" },
        },
      ]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      // 14ct: 140/14+6=16.0" -> 20x20 fits
      // 28ct: 140/28+6=11.0" -> 12x12 fits, and only because it is judged at 28ct;
      // at the 14ct requirement the same piece would be far too small.
      expect(result[0].matchingFabrics.map((f) => f.id)).toEqual(["f-14ct", "f-28ct"]);
    });

    describe("a project's own saved count, with no fabric linked", () => {
      const ownCountChart = (
        overCount: 1 | 2,
        plannedFabricCount: number | null,
        fabric = null as unknown,
      ) => ({
        id: "c1",
        name: "Own Count Chart",
        coverThumbnailUrl: null,
        stitchCount: 19600,
        stitchesWide: 140,
        stitchesHigh: 140,
        designer: null,
        project: { id: "p1", overCount, plannedFabricCount, fabric },
      });
      const piece = (id: string, count: number, edge: number) => ({
        id,
        name: id,
        count,
        shortestEdgeInches: edge,
        longestEdgeInches: edge,
        brand: { name: "Zweigart" },
      });

      it("lists the fitting pieces of its own count first, then every other fitting piece", async () => {
        mockPrisma.chart.findMany.mockResolvedValue([ownCountChart(1, 18)]);
        mockPrisma.fabric.findMany.mockResolvedValue([
          piece("f-14ct", 14, 20),
          piece("f-18ct-a", 18, 20),
          piece("f-28ct", 28, 20),
          piece("f-18ct-small", 18, 10),
          piece("f-18ct-b", 18, 20),
        ]);

        const { getFabricRequirements } = await import("./pattern-dive-actions");
        const result = await getFabricRequirements();

        // Over one, 140 stitches need 140/18+6 = 13.8" at 18ct, 16" at 14ct, 11" at 28ct: every
        // 20" piece fits and the 10" 18ct one does not.
        expect(result[0].matchingFabrics.map((f) => f.id)).toEqual([
          "f-18ct-a",
          "f-18ct-b",
          "f-14ct",
          "f-28ct",
        ]);
      });

      it("lists the over-one-only pieces of its own count first too", async () => {
        mockPrisma.chart.findMany.mockResolvedValue([ownCountChart(2, 18)]);
        mockPrisma.fabric.findMany.mockResolvedValue([
          piece("f-14ct", 14, 20),
          piece("f-28ct", 28, 12),
          piece("f-18ct", 18, 15),
        ]);

        const { getFabricRequirements } = await import("./pattern-dive-actions");
        const result = await getFabricRequirements();

        // Over two, 140 stitches need 26" at 14ct, 21.6" at 18ct, 16" at 28ct, and over one
        // 16", 13.8", 11": each piece covers only the over-one size.
        expect(result[0].matchingFabrics).toEqual([]);
        expect(result[0].overOneOnlyFabrics.map((f) => f.id)).toEqual([
          "f-18ct",
          "f-14ct",
          "f-28ct",
        ]);
      });

      it("keeps the stash's own order when the project has no saved count", async () => {
        mockPrisma.chart.findMany.mockResolvedValue([ownCountChart(1, null)]);
        mockPrisma.fabric.findMany.mockResolvedValue([
          piece("f-18ct", 18, 20),
          piece("f-14ct", 14, 20),
        ]);

        const { getFabricRequirements } = await import("./pattern-dive-actions");
        const result = await getFabricRequirements();

        // The calculator's 14ct default is not a count Beth chose, so it must not lead.
        expect(result[0].matchingFabrics.map((f) => f.id)).toEqual(["f-18ct", "f-14ct"]);
      });

      it("offers only the linked fabric's count when a fabric is linked, whatever count is saved", async () => {
        mockPrisma.chart.findMany.mockResolvedValue([
          ownCountChart(1, 18, {
            id: "f-linked",
            linkedProjects: [{ id: "on-it" }],
            name: "Linked Evenweave",
            count: 28,
            shortestEdgeInches: 20,
            longestEdgeInches: 20,
            brand: { name: "Zweigart" },
          }),
        ]);
        mockPrisma.fabric.findMany.mockResolvedValue([
          piece("f-18ct", 18, 20),
          piece("f-28ct", 28, 20),
        ]);

        const { getFabricRequirements } = await import("./pattern-dive-actions");
        const result = await getFabricRequirements();

        expect(result[0].fabricCount).toBe(28);
        expect(result[0].matchingFabrics.map((f) => f.id)).toEqual(["f-28ct"]);
      });

      it("lets no count lead when the linked fabric has no usable count", async () => {
        mockPrisma.chart.findMany.mockResolvedValue([
          ownCountChart(1, 18, {
            id: "f-linked",
            linkedProjects: [{ id: "on-it" }],
            name: "Uncounted Linen",
            count: 0,
            shortestEdgeInches: 20,
            longestEdgeInches: 20,
            brand: { name: "Zweigart" },
          }),
        ]);
        mockPrisma.fabric.findMany.mockResolvedValue([
          piece("f-14ct", 14, 20),
          piece("f-18ct", 18, 20),
        ]);

        const { getFabricRequirements } = await import("./pattern-dive-actions");
        const result = await getFabricRequirements();

        // The whole stash is offered, but the saved 18 waits while a fabric is linked.
        expect(result[0].matchingFabrics.map((f) => f.id)).toEqual(["f-14ct", "f-18ct"]);
      });
    });

    it("preserves existing behavior: assigned-fabric projects still match by same count", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "Assigned Chart",
          coverThumbnailUrl: null,
          stitchCount: 10000,
          stitchesWide: 100,
          stitchesHigh: 100,
          designer: null,
          project: {
            id: "p1",
            overCount: 1,
            fabric: {
              linkedProjects: [{ id: "on-it" }],
              id: "f-assigned",
              name: "Assigned 14ct",
              count: 14,
              shortestEdgeInches: 20,
              longestEdgeInches: 25,
              brand: { name: "Zweigart" },
            },
          },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([
        {
          id: "f-14ct",
          name: "14ct Match",
          count: 14,
          shortestEdgeInches: 20,
          longestEdgeInches: 25,
          brand: { name: "Zweigart" },
        },
        {
          id: "f-16ct",
          name: "16ct No Match",
          count: 16,
          shortestEdgeInches: 30,
          longestEdgeInches: 40,
          brand: { name: "DMC" },
        },
      ]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      // Only 14ct should match (same count as assigned)
      expect(result[0].matchingFabrics).toHaveLength(1);
      expect(result[0].matchingFabrics[0].id).toBe("f-14ct");
    });

    it("counts a stash piece with no size recorded instead of judging it too small", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "No Fabric Chart",
          coverThumbnailUrl: null,
          stitchCount: 10000,
          stitchesWide: 140,
          stitchesHigh: 140,
          designer: null,
          project: { id: "p1", overCount: 1, fabric: null },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([
        {
          id: "f-unmeasured",
          name: "Never Measured",
          count: 14,
          shortestEdgeInches: 0,
          longestEdgeInches: 0,
          brand: { name: "Zweigart" },
        },
        {
          id: "f-fits",
          name: "Big Aida",
          count: 14,
          shortestEdgeInches: 20,
          longestEdgeInches: 20,
          brand: { name: "Zweigart" },
        },
      ]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      expect(result[0].matchingFabrics.map((f) => f.id)).toEqual(["f-fits"]);
      expect(result[0].unmeasuredCandidateCount).toBe(1);
    });

    it("reports no unmeasured candidates when every stash piece has a size", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "No Fabric Chart",
          coverThumbnailUrl: null,
          stitchCount: 10000,
          stitchesWide: 140,
          stitchesHigh: 140,
          designer: null,
          project: { id: "p1", overCount: 1, fabric: null },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([
        {
          id: "f-too-small",
          name: "Small Aida",
          count: 14,
          shortestEdgeInches: 8,
          longestEdgeInches: 8,
          brand: { name: "Zweigart" },
        },
      ]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      expect(result[0].matchingFabrics).toHaveLength(0);
      expect(result[0].unmeasuredCandidateCount).toBe(0);
    });

    it("treats a fabric count of zero as no usable count, not an infinite requirement", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "Zero Count Chart",
          coverThumbnailUrl: null,
          stitchCount: 10000,
          stitchesWide: 140,
          stitchesHigh: 140,
          designer: null,
          project: {
            id: "p1",
            overCount: 1,
            fabric: {
              linkedProjects: [{ id: "on-it" }],
              id: "f-assigned",
              name: "Bad Data",
              count: 0,
              shortestEdgeInches: 20,
              longestEdgeInches: 20,
              brand: { name: "Zweigart" },
            },
          },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([
        {
          id: "f-14ct",
          name: "14ct Aida",
          count: 14,
          shortestEdgeInches: 20,
          longestEdgeInches: 20,
          brand: { name: "Zweigart" },
        },
      ]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      expect(result[0].requiredWidth).toBeNull();
      expect(result[0].requiredHeight).toBeNull();
      // With no usable count, every piece is judged at its own count: 140/14+6 = 16" fits 20x20.
      expect(result[0].matchingFabrics.map((f) => f.id)).toEqual(["f-14ct"]);
    });

    it("reports requiredWidth/Height exactly, without rounding to a tenth of an inch", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "Chart",
          coverThumbnailUrl: null,
          stitchCount: 60000,
          stitchesWide: 200,
          stitchesHigh: 300,
          designer: null,
          project: {
            id: "p1",
            overCount: 1,
            fabric: {
              linkedProjects: [{ id: "on-it" }],
              id: "f-assigned",
              name: "Assigned",
              count: 14,
              shortestEdgeInches: 25,
              longestEdgeInches: 30,
              brand: { name: "Zweigart" },
            },
          },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      expect(result[0].requiredWidth).toBe(20.285714285714285);
      expect(result[0].requiredHeight).toBe(27.428571428571427);
    });

    it("excludes a fabric that misses the requirement by less than a tenth of an inch", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "Near Miss Chart",
          coverThumbnailUrl: null,
          stitchCount: 83521,
          stitchesWide: 289,
          stitchesHigh: 289,
          designer: null,
          project: {
            id: "p1",
            overCount: 1,
            fabric: null,
          },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([
        {
          id: "f-near-miss",
          name: "26.6 inch square",
          count: 14,
          shortestEdgeInches: 26.6,
          longestEdgeInches: 26.6,
          brand: { name: "Zweigart" },
        },
      ]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      // Required is 289/14+6 = 26.642857…", so a 26.6" square is short.
      expect(result[0].matchingFabrics).toHaveLength(0);
    });

    it("sizes an over-two project at the fabric's effective count", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "Linen Chart",
          coverThumbnailUrl: null,
          stitchCount: 60000,
          stitchesWide: 200,
          stitchesHigh: 300,
          designer: null,
          project: {
            id: "p1",
            overCount: 2,
            fabric: {
              linkedProjects: [{ id: "on-it" }],
              id: "f1",
              name: "28ct Linen",
              count: 28,
              shortestEdgeInches: 30,
              longestEdgeInches: 40,
              brand: { name: "Zweigart" },
            },
          },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      // 28ct worked over two behaves like 14ct: the size is the 14ct size, exactly.
      expect(result[0].requiredWidth).toBe(200 / 14 + 6);
      expect(result[0].requiredHeight).toBe(300 / 14 + 6);
    });

    it("leaves an over-one project's required size exactly as it was", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "Aida Chart",
          coverThumbnailUrl: null,
          stitchCount: 60000,
          stitchesWide: 200,
          stitchesHigh: 300,
          designer: null,
          project: {
            id: "p1",
            overCount: 1,
            fabric: {
              linkedProjects: [{ id: "on-it" }],
              id: "f1",
              name: "28ct Aida",
              count: 28,
              shortestEdgeInches: 30,
              longestEdgeInches: 40,
              brand: { name: "Zweigart" },
            },
          },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      expect(result[0].requiredWidth).toBe(200 / 28 + 6);
      expect(result[0].requiredHeight).toBe(300 / 28 + 6);
    });

    it("judges each stash piece at its own count divided by the project's over-count", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "No Fabric, Over Two",
          coverThumbnailUrl: null,
          stitchCount: 20000,
          stitchesWide: 200,
          stitchesHigh: 100,
          designer: null,
          project: {
            id: "p1",
            overCount: 2,
            fabric: null,
          },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([
        {
          id: "f-big",
          name: "Big 28ct",
          count: 28,
          shortestEdgeInches: 30,
          longestEdgeInches: 40,
          brand: { name: "Zweigart" },
        },
        {
          id: "f-over-one-only",
          name: "Small 28ct",
          count: 28,
          shortestEdgeInches: 15,
          longestEdgeInches: 20,
          brand: { name: "Zweigart" },
        },
      ]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      // At 28ct over two the requirement is 200/14+6 = 20.3" x 100/14+6 = 13.1", so the 15x20
      // piece — which would have fitted the 13.1" x 9.6" over-one requirement — no longer does.
      expect(result[0].matchingFabrics.map((f) => f.id)).toEqual(["f-big"]);
    });

    it("selects the project's over-count so the size never falls back to a guess", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([]);
      mockPrisma.fabric.findMany.mockResolvedValue([]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      await getFabricRequirements();

      expect(mockPrisma.chart.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          select: expect.objectContaining({
            project: expect.objectContaining({
              select: expect.objectContaining({ overCount: true }),
            }),
          }),
        }),
      );
    });

    it("reads only the chart and fabric columns the matching uses", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([]);
      mockPrisma.fabric.findMany.mockResolvedValue([]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      await getFabricRequirements();

      const chartQuery = mockPrisma.chart.findMany.mock.calls[0][0];
      expect(chartQuery).not.toHaveProperty("include");
      expect(Object.keys(chartQuery.select).sort()).toEqual([
        "coverImageUrl",
        "coverThumbnailUrl",
        "designer",
        "id",
        "isFormalKit",
        "name",
        "project",
        "stitchCount",
        "stitchesHigh",
        "stitchesWide",
      ]);
      const fabricQuery = mockPrisma.fabric.findMany.mock.calls[0][0];
      expect(fabricQuery).not.toHaveProperty("include");
      expect(Object.keys(fabricQuery.select).sort()).toEqual([
        "brand",
        "count",
        "id",
        "longestEdgeInches",
        "name",
        "shortestEdgeInches",
      ]);
    });

    it("reports the project's over-count on the row", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "Linen Chart",
          coverThumbnailUrl: null,
          stitchCount: 20000,
          stitchesWide: 200,
          stitchesHigh: 100,
          designer: null,
          project: {
            id: "p1",
            overCount: 2,
            fabric: null,
          },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      expect(result[0].overCount).toBe(2);
    });

    it("shows a piece that fits only at over one instead of hiding it, without counting it as fitting", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "No Fabric, Over Two",
          coverThumbnailUrl: null,
          stitchCount: 20000,
          stitchesWide: 200,
          stitchesHigh: 100,
          designer: null,
          project: { id: "p1", overCount: 2, fabric: null },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([
        {
          id: "f-big",
          name: "Big 28ct",
          count: 28,
          shortestEdgeInches: 30,
          longestEdgeInches: 40,
          brand: { name: "Zweigart" },
        },
        {
          id: "f-over-one-only",
          name: "Small 28ct",
          count: 28,
          shortestEdgeInches: 15,
          longestEdgeInches: 20,
          brand: { name: "Zweigart" },
        },
      ]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      // FAB-007: at 28ct over two the requirement is 20.3" x 13.1" and the 15x20 piece misses it,
      // but it covers the 13.1" x 9.6" over-one requirement — so it is offered with the qualifier
      // rather than hidden, and stays out of the pieces that fit.
      expect(result[0].matchingFabrics.map((f) => f.id)).toEqual(["f-big"]);
      expect(result[0].overOneOnlyFabrics.map((f) => f.id)).toEqual(["f-over-one-only"]);
    });

    it("still leaves out a piece that is too small at over one as well", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "No Fabric, Over Two",
          coverThumbnailUrl: null,
          stitchCount: 20000,
          stitchesWide: 200,
          stitchesHigh: 100,
          designer: null,
          project: { id: "p1", overCount: 2, fabric: null },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([
        {
          id: "f-tiny",
          name: "Scrap 28ct",
          count: 28,
          shortestEdgeInches: 5,
          longestEdgeInches: 6,
          brand: { name: "Zweigart" },
        },
      ]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      // FAB-006 unchanged: a piece too small either way is not offered at all.
      expect(result[0].matchingFabrics).toEqual([]);
      expect(result[0].overOneOnlyFabrics).toEqual([]);
    });

    it("leaves an over-one project with no over-one-only pieces at all", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "No Fabric, Over One",
          coverThumbnailUrl: null,
          stitchCount: 20000,
          stitchesWide: 200,
          stitchesHigh: 100,
          designer: null,
          project: { id: "p1", overCount: 1, fabric: null },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([
        {
          id: "f-fits",
          name: "Roomy 28ct",
          count: 28,
          shortestEdgeInches: 15,
          longestEdgeInches: 20,
          brand: { name: "Zweigart" },
        },
        {
          id: "f-tiny",
          name: "Scrap 28ct",
          count: 28,
          shortestEdgeInches: 5,
          longestEdgeInches: 6,
          brand: { name: "Zweigart" },
        },
      ]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      expect(result[0].matchingFabrics.map((f) => f.id)).toEqual(["f-fits"]);
      expect(result[0].overOneOnlyFabrics).toEqual([]);
    });

    it("offers the same stash piece to every project of that count, not just the first", async () => {
      const chart = (id: string, projectId: string) => ({
        id,
        name: `Chart ${id}`,
        coverThumbnailUrl: null,
        stitchCount: 10000,
        stitchesWide: 100,
        stitchesHigh: 100,
        designer: null,
        project: {
          id: projectId,
          overCount: 1,
          fabric: {
            linkedProjects: [{ id: "on-it" }],
            id: `f-assigned-${id}`,
            name: "Assigned 14ct",
            count: 14,
            shortestEdgeInches: 20,
            longestEdgeInches: 25,
            brand: { name: "Zweigart" },
          },
        },
      });
      mockPrisma.chart.findMany.mockResolvedValue([chart("c1", "p1"), chart("c2", "p2")]);
      mockPrisma.fabric.findMany.mockResolvedValue([
        {
          id: "f-14ct",
          name: "14ct Match",
          count: 14,
          shortestEdgeInches: 20,
          longestEdgeInches: 25,
          brand: { name: "Zweigart" },
        },
      ]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      expect(result[0].matchingFabrics.map((f) => f.id)).toEqual(["f-14ct"]);
      expect(result[1].matchingFabrics.map((f) => f.id)).toEqual(["f-14ct"]);
    });

    it("serves an unassigned project from the whole stash while its neighbour sees one count", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "No Fabric Yet",
          coverThumbnailUrl: null,
          stitchCount: 10000,
          stitchesWide: 100,
          stitchesHigh: 100,
          designer: null,
          project: { id: "p1", overCount: 1, fabric: null },
        },
        {
          id: "c2",
          name: "Assigned 14ct",
          coverThumbnailUrl: null,
          stitchCount: 10000,
          stitchesWide: 100,
          stitchesHigh: 100,
          designer: null,
          project: {
            id: "p2",
            overCount: 1,
            fabric: {
              linkedProjects: [{ id: "on-it" }],
              id: "f-assigned",
              name: "Assigned 14ct",
              count: 14,
              shortestEdgeInches: 20,
              longestEdgeInches: 25,
              brand: { name: "Zweigart" },
            },
          },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([
        {
          id: "f-14ct",
          name: "14ct Piece",
          count: 14,
          shortestEdgeInches: 20,
          longestEdgeInches: 25,
          brand: { name: "Zweigart" },
        },
        {
          id: "f-16ct",
          name: "16ct Piece",
          count: 16,
          shortestEdgeInches: 20,
          longestEdgeInches: 25,
          brand: { name: "DMC" },
        },
      ]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      // The unassigned project judges every piece at its own count; the assigned one sees 14ct only
      expect(result[0].matchingFabrics.map((f) => f.id)).toEqual(["f-14ct", "f-16ct"]);
      expect(result[1].matchingFabrics.map((f) => f.id)).toEqual(["f-14ct"]);
    });

    it("offers nothing when the stash holds no piece of the project's count", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "Assigned 14ct",
          coverThumbnailUrl: null,
          stitchCount: 10000,
          stitchesWide: 100,
          stitchesHigh: 100,
          designer: null,
          project: {
            id: "p1",
            overCount: 1,
            fabric: {
              linkedProjects: [{ id: "on-it" }],
              id: "f-assigned",
              name: "Assigned 14ct",
              count: 14,
              shortestEdgeInches: 20,
              longestEdgeInches: 25,
              brand: { name: "Zweigart" },
            },
          },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([
        {
          id: "f-16ct",
          name: "Roomy 16ct",
          count: 16,
          shortestEdgeInches: 30,
          longestEdgeInches: 40,
          brand: { name: "DMC" },
        },
      ]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      // A 16ct piece is not a candidate for a 14ct project however large it is — falling back to
      // the whole stash here would offer Beth fabric she cannot use.
      expect(result[0].matchingFabrics).toEqual([]);
      expect(result[0].overOneOnlyFabrics).toEqual([]);
      expect(result[0].unmeasuredCandidateCount).toBe(0);
    });

    it("counts unmeasured pieces of the project's own count only", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "Assigned 14ct",
          coverThumbnailUrl: null,
          stitchCount: 10000,
          stitchesWide: 100,
          stitchesHigh: 100,
          designer: null,
          project: {
            id: "p1",
            overCount: 1,
            fabric: {
              linkedProjects: [{ id: "on-it" }],
              id: "f-assigned",
              name: "Assigned 14ct",
              count: 14,
              shortestEdgeInches: 20,
              longestEdgeInches: 25,
              brand: { name: "Zweigart" },
            },
          },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([
        {
          id: "f-14ct",
          name: "14ct Match",
          count: 14,
          shortestEdgeInches: 20,
          longestEdgeInches: 25,
          brand: { name: "Zweigart" },
        },
        {
          id: "f-16ct-unmeasured",
          name: "16ct, no size recorded",
          count: 16,
          shortestEdgeInches: 0,
          longestEdgeInches: 0,
          brand: { name: "DMC" },
        },
      ]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      expect(result[0].matchingFabrics.map((f) => f.id)).toEqual(["f-14ct"]);
      // The unmeasured piece is a different count, so it is not a candidate and must not appear
      // in this project's "we could not judge these" tally.
      expect(result[0].unmeasuredCandidateCount).toBe(0);
    });

    it("applies the qualifier to a project that already has fabric assigned, too", async () => {
      mockPrisma.chart.findMany.mockResolvedValue([
        {
          id: "c1",
          name: "Assigned, Over Two",
          coverThumbnailUrl: null,
          stitchCount: 20000,
          stitchesWide: 200,
          stitchesHigh: 100,
          designer: null,
          project: {
            id: "p1",
            overCount: 2,
            fabric: {
              linkedProjects: [{ id: "on-it" }],
              id: "f-assigned",
              name: "Assigned 28ct",
              count: 28,
              shortestEdgeInches: 30,
              longestEdgeInches: 40,
              brand: { name: "Zweigart" },
            },
          },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([
        {
          id: "f-over-one-only",
          name: "Spare 28ct",
          count: 28,
          shortestEdgeInches: 15,
          longestEdgeInches: 20,
          brand: { name: "Zweigart" },
        },
      ]);

      const { getFabricRequirements } = await import("./pattern-dive-actions");
      const result = await getFabricRequirements();

      expect(result[0].matchingFabrics).toEqual([]);
      expect(result[0].overOneOnlyFabrics.map((f) => f.id)).toEqual(["f-over-one-only"]);
    });
  });

  describe("independent reads", () => {
    it.each([
      ["getFabricRequirements", "chart"],
      ["getStorageGroups", "project"],
    ] as const)(
      "%s asks for the fabric without waiting for the first read",
      async (name, first) => {
        let finishFirst: (rows: never[]) => void = () => {};
        mockPrisma[first].findMany.mockReturnValueOnce(
          new Promise<never[]>((resolve) => {
            finishFirst = resolve;
          }),
        );
        mockPrisma.fabric.findMany.mockResolvedValueOnce([]);

        const actions = await import("./pattern-dive-actions");
        const pending = actions[name]();
        await vi.waitFor(() => expect(mockPrisma[first].findMany).toHaveBeenCalled());
        expect(mockPrisma.fabric.findMany).toHaveBeenCalledTimes(1);

        finishFirst([]);
        expect(await pending).toEqual([]);
      },
    );
  });

  describe("getStorageGroups", () => {
    it("rejects unauthenticated calls", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { getStorageGroups } = await import("./pattern-dive-actions");
      await expect(getStorageGroups()).rejects.toThrow("Unauthorized");
    });

    it("asks only for the signed-in user's projects, and fabric that is theirs or unassigned", async () => {
      mockPrisma.project.findMany.mockResolvedValue([]);
      mockPrisma.fabric.findMany.mockResolvedValue([]);

      const { getStorageGroups } = await import("./pattern-dive-actions");
      await getStorageGroups();

      expect(mockPrisma.project.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: "user-1" } }),
      );
      expect(mockPrisma.fabric.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { linkedProjects: { every: { userId: "user-1" } } },
        }),
      );
    });

    it("groups projects by storage location", async () => {
      mockPrisma.project.findMany.mockResolvedValue([
        {
          id: "p1",
          status: "IN_PROGRESS",
          storageLocationId: "sl-1",
          storageLocation: { id: "sl-1", name: "Bin A" },
          chart: { id: "c1", name: "Chart 1", coverThumbnailUrl: null },
        },
        {
          id: "p2",
          status: "UNSTARTED",
          storageLocationId: "sl-1",
          storageLocation: { id: "sl-1", name: "Bin A" },
          chart: { id: "c2", name: "Chart 2", coverThumbnailUrl: null },
        },
        {
          id: "p3",
          status: "KITTED",
          storageLocationId: "sl-2",
          storageLocation: { id: "sl-2", name: "Shelf B" },
          chart: { id: "c3", name: "Chart 3", coverThumbnailUrl: null },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([]);

      const { getStorageGroups } = await import("./pattern-dive-actions");
      const result = await getStorageGroups();

      const binA = result.find((g) => g.locationName === "Bin A")!;
      expect(binA.items).toHaveLength(2);
      expect(binA.items.every((i) => i.type === "project")).toBe(true);

      const shelfB = result.find((g) => g.locationName === "Shelf B")!;
      expect(shelfB.items).toHaveLength(1);
    });

    it("groups fabrics into the No Location group", async () => {
      mockPrisma.project.findMany.mockResolvedValue([]);
      mockPrisma.fabric.findMany.mockResolvedValue([
        {
          id: "f1",
          name: "White Aida",
          count: 14,
          brand: { name: "Zweigart" },
        },
        {
          id: "f2",
          name: "Black Evenweave",
          count: 28,
          brand: { name: "DMC" },
        },
      ]);

      const { getStorageGroups } = await import("./pattern-dive-actions");
      const result = await getStorageGroups();

      const noLoc = result.find((g) => g.locationId === null)!;
      expect(noLoc.locationName).toBe("No Location");
      expect(noLoc.items).toHaveLength(2);
      expect(noLoc.items.every((i) => i.type === "fabric")).toBe(true);
      expect(noLoc.items[0].fabricCount).toBe(14);
      expect(noLoc.items[0].brandName).toBe("Zweigart");
    });

    it("projects with no storage location go into No Location group", async () => {
      mockPrisma.project.findMany.mockResolvedValue([
        {
          id: "p1",
          status: "UNSTARTED",
          storageLocationId: null,
          storageLocation: null,
          chart: { id: "c1", name: "Homeless Chart", coverThumbnailUrl: null },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([]);

      const { getStorageGroups } = await import("./pattern-dive-actions");
      const result = await getStorageGroups();

      expect(result).toHaveLength(1);
      expect(result[0].locationId).toBeNull();
      expect(result[0].locationName).toBe("No Location");
      expect(result[0].items[0].name).toBe("Homeless Chart");
    });

    it("returns StorageGroup[] with correct item types and sorts named locations first", async () => {
      mockPrisma.project.findMany.mockResolvedValue([
        {
          id: "p1",
          status: "IN_PROGRESS",
          storageLocationId: "sl-1",
          storageLocation: { id: "sl-1", name: "Bin A" },
          chart: { id: "c1", name: "Chart 1", coverThumbnailUrl: null },
        },
        {
          id: "p2",
          status: "UNSTARTED",
          storageLocationId: null,
          storageLocation: null,
          chart: { id: "c2", name: "Chart 2", coverThumbnailUrl: null },
        },
      ]);
      mockPrisma.fabric.findMany.mockResolvedValue([
        {
          id: "f1",
          name: "Aida",
          count: 14,
          brand: { name: "Zweigart" },
        },
      ]);

      const { getStorageGroups } = await import("./pattern-dive-actions");
      const result = await getStorageGroups();

      // Named locations first, "No Location" last
      expect(result[0].locationName).toBe("Bin A");
      expect(result[0].locationId).toBe("sl-1");
      expect(result[1].locationName).toBe("No Location");
      expect(result[1].locationId).toBeNull();

      // "No Location" has both the unassigned project and the fabric
      expect(result[1].items).toHaveLength(2);
    });
  });

  describe("assignFabricToProject", () => {
    it("rejects unauthenticated calls", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { assignFabricToProject } = await import("./pattern-dive-actions");
      await expect(assignFabricToProject("fabric-1", "project-1")).rejects.toThrow("Unauthorized");
    });

    it("verifies project ownership before linking", async () => {
      // Project belongs to a different user
      mockPrisma.project.findUnique.mockResolvedValue({
        userId: "other-user",
        chartId: "c1",
        fabricId: null,
      });

      const { assignFabricToProject } = await import("./pattern-dive-actions");
      const result = await assignFabricToProject("fabric-1", "project-1");

      expect(result).toEqual({ success: false, error: "Project not found" });
      expect(mockPrisma.project.update).not.toHaveBeenCalled();
    });

    it("returns error when project not found", async () => {
      mockPrisma.project.findUnique.mockResolvedValue(null);

      const { assignFabricToProject } = await import("./pattern-dive-actions");
      const result = await assignFabricToProject("fabric-1", "nonexistent");

      expect(result).toEqual({ success: false, error: "Project not found" });
    });

    it.each([
      ["fabric id", { nested: true }, "project-1", "Fabric not found"],
      ["fabric id", "", "project-1", "Fabric not found"],
      ["project id", "fabric-1", 7, "Project not found"],
      ["project id", "fabric-1", "", "Project not found"],
    ])("refuses a malformed %s (%j, %j)", async (_which, fabricId, projectId, error) => {
      const { assignFabricToProject } = await import("./pattern-dive-actions");
      const result = await assignFabricToProject(fabricId as string, projectId as string);

      expect(result).toEqual({ success: false, error });
      expect(mockPrisma.project.findUnique).not.toHaveBeenCalled();
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    it("returns an error instead of throwing when the project lookup fails", async () => {
      mockPrisma.project.findUnique.mockRejectedValue(new Error("DB down"));
      vi.spyOn(console, "error").mockImplementation(() => {});

      const { assignFabricToProject } = await import("./pattern-dive-actions");
      const result = await assignFabricToProject("fabric-1", "project-1");

      expect(result).toEqual({ success: false, error: "Failed to assign fabric" });
    });

    it("links fabric to project", async () => {
      mockPrisma.project.findUnique.mockResolvedValue({
        userId: "user-1",
        chartId: "c1",
        fabricId: null,
      });
      const txMock = {
        fabric: { findUnique: vi.fn().mockResolvedValue({ linkedProjects: [] }) },
        project: { findUnique: vi.fn(), update: vi.fn().mockResolvedValue({}) },
        $queryRaw: vi.fn(),
      };
      mockPrisma.$transaction.mockImplementation(
        async (fn: (tx: typeof txMock) => Promise<unknown>) => fn(txMock),
      );

      const { assignFabricToProject } = await import("./pattern-dive-actions");
      const result = await assignFabricToProject("fabric-1", "project-1");

      expect(result).toEqual({ success: true });
      expect(txMock.project.update.mock.calls).toEqual([
        [{ where: { id: "project-1" }, data: { fabricId: "fabric-1" } }],
      ]);
    });

    it("unlinks previous fabric if one was linked", async () => {
      mockPrisma.project.findUnique.mockResolvedValue({
        userId: "user-1",
        chartId: "c1",
        fabricId: "old-fabric",
      });
      const txMock = {
        fabric: { findUnique: vi.fn().mockResolvedValue({ linkedProjects: [] }) },
        project: { findUnique: vi.fn(), update: vi.fn().mockResolvedValue({}) },
        $queryRaw: vi.fn(),
      };
      mockPrisma.$transaction.mockImplementation(
        async (fn: (tx: typeof txMock) => Promise<unknown>) => fn(txMock),
      );

      const { assignFabricToProject } = await import("./pattern-dive-actions");
      const result = await assignFabricToProject("new-fabric", "project-1");

      expect(result).toEqual({ success: true });

      // The project names one piece, so the new one in its place is both the unlink and the link
      expect(txMock.project.update.mock.calls).toEqual([
        [{ where: { id: "project-1" }, data: { fabricId: "new-fabric" } }],
      ]);
    });

    it("wraps unlink and link in a $transaction", async () => {
      // Setup: project with existing fabric
      const txMock = {
        fabric: { findUnique: vi.fn().mockResolvedValue({ linkedProjects: [] }) },
        project: { findUnique: vi.fn(), update: vi.fn().mockResolvedValue({}) },
        $queryRaw: vi.fn(),
      };
      mockPrisma.project.findUnique.mockResolvedValue({
        userId: "user-1",
        chartId: "c1",
        fabricId: "old-fabric",
      });
      mockPrisma.$transaction.mockImplementation(
        async (fn: (tx: typeof txMock) => Promise<unknown>) => fn(txMock),
      );

      const { assignFabricToProject } = await import("./pattern-dive-actions");
      const result = await assignFabricToProject("new-fabric", "project-1");

      expect(result).toEqual({ success: true });
      expect(mockPrisma.$transaction).toHaveBeenCalled();
      // Both halves of the swap are one write, inside tx
      expect(txMock.project.update.mock.calls).toEqual([
        [{ where: { id: "project-1" }, data: { fabricId: "new-fabric" } }],
      ]);
    });

    it("rejects when fabric is already linked to another project", async () => {
      mockPrisma.project.findUnique.mockResolvedValue({
        userId: "user-1",
        chartId: "c1",
        fabricId: null,
      });
      // Fabric already linked to a different project
      const txMock = {
        fabric: {
          findUnique: vi.fn().mockResolvedValue({
            linkedProjects: [{ id: "other-project", userId: "user-1", group: null }],
          }),
        },
        project: { update: vi.fn() },
        $queryRaw: vi.fn(),
      };
      mockPrisma.$transaction.mockImplementation(
        async (fn: (tx: typeof txMock) => Promise<unknown>) => fn(txMock),
      );

      const { assignFabricToProject } = await import("./pattern-dive-actions");
      const result = await assignFabricToProject("fabric-1", "project-1");

      expect(result).toEqual({
        success: false,
        error: "Fabric is already assigned to another project",
      });
      expect(txMock.project.update).not.toHaveBeenCalled();
    });

    it("revalidates paths after linking", async () => {
      mockPrisma.project.findUnique.mockResolvedValue({
        userId: "user-1",
        chartId: "c1",
        fabricId: null,
      });
      const txMock = {
        fabric: { findUnique: vi.fn().mockResolvedValue({ linkedProjects: [] }) },
        project: { findUnique: vi.fn(), update: vi.fn().mockResolvedValue({}) },
        $queryRaw: vi.fn(),
      };
      mockPrisma.$transaction.mockImplementation(
        async (fn: (tx: typeof txMock) => Promise<unknown>) => fn(txMock),
      );

      const { revalidatePath } = await import("next/cache");
      const { assignFabricToProject } = await import("./pattern-dive-actions");
      await assignFabricToProject("fabric-1", "project-1");

      expect(revalidatePath).toHaveBeenCalledWith("/charts/c1");
      expect(revalidatePath).toHaveBeenCalledWith("/charts");
    });

    function txLinkingFabric(linkedProjectId: string | null = null) {
      return {
        fabric: {
          findUnique: vi.fn().mockResolvedValue({
            linkedProjects: linkedProjectId
              ? [{ id: linkedProjectId, userId: "user-1", group: null }]
              : [],
          }),
        },
        project: {
          update: vi.fn().mockResolvedValue({}),
          updateMany: vi.fn(),
          findUnique: vi
            .fn()
            .mockResolvedValue(createMockProjectForNeeds({ fabric: { count: 18 } })),
        },
        projectThread: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
        $queryRaw: vi.fn(),
      };
    }

    it("reworks the project's calculated needs at the fabric's count", async () => {
      mockPrisma.project.findUnique.mockResolvedValue({
        userId: "user-1",
        chartId: "c1",
        fabricId: null,
      });
      const txMock = txLinkingFabric();
      mockPrisma.$transaction.mockImplementation(
        async (fn: (tx: typeof txMock) => Promise<unknown>) => fn(txMock),
      );

      const { revalidatePath } = await import("next/cache");
      const { assignFabricToProject } = await import("./pattern-dive-actions");
      const result = await assignFabricToProject("fabric-1", "project-1");

      expect(result).toEqual({ success: true });
      expect(txMock.projectThread.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ["pt-1"] } },
        data: { quantityRequired: 10 },
      });
      expect(revalidatePath).toHaveBeenCalledWith("/shopping");
    });

    it("links the fabric first, then reworks inside the same transaction", async () => {
      mockPrisma.project.findUnique.mockResolvedValue({
        userId: "user-1",
        chartId: "c1",
        fabricId: null,
      });
      const txMock = txLinkingFabric();
      mockPrisma.$transaction.mockImplementation(
        async (fn: (tx: typeof txMock) => Promise<unknown>) => fn(txMock),
      );

      const { assignFabricToProject } = await import("./pattern-dive-actions");
      await assignFabricToProject("fabric-1", "project-1");

      expectReworkAfter(txMock.project.update, txMock);
    });

    // Two saves at once would otherwise both find the piece free and leave it on two projects
    it("holds the project, then the piece, before reading who is on it", async () => {
      mockPrisma.project.findUnique.mockResolvedValue({
        userId: "user-1",
        chartId: "c1",
        fabricId: null,
      });
      const txMock = txLinkingFabric();
      mockPrisma.$transaction.mockImplementation(
        async (fn: (tx: typeof txMock) => Promise<unknown>) => fn(txMock),
      );

      const { assignFabricToProject } = await import("./pattern-dive-actions");
      await assignFabricToProject("fabric-1", "project-1");

      expect(txMock.$queryRaw.mock.calls.map(([, id]) => id)).toEqual(["project-1", "fabric-1"]);
      expect(txMock.$queryRaw.mock.invocationCallOrder[1]).toBeLessThan(
        txMock.fabric.findUnique.mock.invocationCallOrder[0],
      );
    });

    it("leaves the needs alone when the project already holds that fabric", async () => {
      mockPrisma.project.findUnique.mockResolvedValue({
        userId: "user-1",
        chartId: "c1",
        fabricId: "fabric-1",
      });
      const txMock = txLinkingFabric("project-1");
      mockPrisma.$transaction.mockImplementation(
        async (fn: (tx: typeof txMock) => Promise<unknown>) => fn(txMock),
      );

      const { assignFabricToProject } = await import("./pattern-dive-actions");
      const result = await assignFabricToProject("fabric-1", "project-1");

      expect(result).toEqual({ success: true });
      expect(txMock.project.findUnique).not.toHaveBeenCalled();
    });

    it("assignFabricToProject calls revalidateTag('stats') after linking", async () => {
      mockPrisma.project.findUnique.mockResolvedValue({
        userId: "user-1",
        chartId: "c1",
        fabricId: null,
      });
      const txMock = txLinkingFabric();
      mockPrisma.$transaction.mockImplementation(
        async (fn: (tx: typeof txMock) => Promise<unknown>) => fn(txMock),
      );

      const { revalidateTag } = await import("next/cache");
      const { assignFabricToProject } = await import("./pattern-dive-actions");
      await assignFabricToProject("fabric-1", "project-1");

      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("assignFabricToProject does not invalidate stats when the fabric is taken", async () => {
      mockPrisma.project.findUnique.mockResolvedValue({
        userId: "user-1",
        chartId: "c1",
        fabricId: null,
      });
      const txMock = txLinkingFabric("other-project");
      mockPrisma.$transaction.mockImplementation(
        async (fn: (tx: typeof txMock) => Promise<unknown>) => fn(txMock),
      );

      const { revalidateTag } = await import("next/cache");
      const { assignFabricToProject } = await import("./pattern-dive-actions");
      const result = await assignFabricToProject("fabric-1", "project-1");

      expect(result.success).toBe(false);
      expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
    });

    it("fails the whole assignment when the rework fails", async () => {
      mockPrisma.project.findUnique.mockResolvedValue({
        userId: "user-1",
        chartId: "c1",
        fabricId: null,
      });
      const txMock = txLinkingFabric();
      txMock.projectThread.updateMany.mockRejectedValueOnce(new Error("DB down"));
      mockPrisma.$transaction.mockImplementation(
        async (fn: (tx: typeof txMock) => Promise<unknown>) => fn(txMock),
      );
      vi.spyOn(console, "error").mockImplementation(() => {});

      const { assignFabricToProject } = await import("./pattern-dive-actions");
      const result = await assignFabricToProject("fabric-1", "project-1");

      expect(result).toEqual({ success: false, error: "Failed to assign fabric" });
    });
  });

  describe("unassignFabricFromProject", () => {
    beforeEach(() => {
      mockPrisma.$transaction.mockImplementation((fn: (tx: typeof mockPrisma) => unknown) =>
        fn(mockPrisma),
      );
    });

    it("rejects unauthenticated calls", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const { unassignFabricFromProject } = await import("./pattern-dive-actions");
      await expect(unassignFabricFromProject("project-1")).rejects.toThrow("Unauthorized");
    });

    it("refuses a project that belongs to someone else, touching no fabric", async () => {
      mockPrisma.project.findUnique.mockResolvedValue({
        userId: "other-user",
        chartId: "c1",
        fabricId: "fabric-1",
      });

      const { unassignFabricFromProject } = await import("./pattern-dive-actions");
      const result = await unassignFabricFromProject("project-1");

      expect(result).toEqual({ success: false, error: "Project not found" });
      expect(mockPrisma.project.update).not.toHaveBeenCalled();
    });

    it("returns an error when the project does not exist", async () => {
      mockPrisma.project.findUnique.mockResolvedValue(null);

      const { unassignFabricFromProject } = await import("./pattern-dive-actions");
      const result = await unassignFabricFromProject("nonexistent");

      expect(result).toEqual({ success: false, error: "Project not found" });
    });

    it("refuses a project id that is not a string", async () => {
      const { unassignFabricFromProject } = await import("./pattern-dive-actions");
      const result = await unassignFabricFromProject(unvalidatedPayload({ id: "project-1" }));

      expect(result).toEqual({ success: false, error: "Project not found" });
      expect(mockPrisma.project.findUnique).not.toHaveBeenCalled();
    });

    it("unlinks the project's fabric, returning it to the stash", async () => {
      mockPrisma.project.findUnique.mockResolvedValue({
        userId: "user-1",
        chartId: "c1",
        fabricId: "fabric-1",
        projectThreads: [],
      });

      const { revalidatePath } = await import("next/cache");
      const { unassignFabricFromProject } = await import("./pattern-dive-actions");
      const result = await unassignFabricFromProject("project-1");

      expect(result).toEqual({ success: true });
      expect(mockPrisma.project.update).toHaveBeenCalledWith({
        where: { id: "project-1" },
        data: { fabricId: null },
      });
      expect(revalidatePath).toHaveBeenCalledWith("/charts/c1");
      expect(revalidatePath).toHaveBeenCalledWith("/charts");
    });

    it("succeeds without a write when the project has no fabric", async () => {
      mockPrisma.project.findUnique.mockResolvedValue({
        userId: "user-1",
        chartId: "c1",
        fabricId: null,
      });

      const { unassignFabricFromProject } = await import("./pattern-dive-actions");
      const result = await unassignFabricFromProject("project-1");

      expect(result).toEqual({ success: true });
      expect(mockPrisma.project.update).not.toHaveBeenCalled();
    });

    it("returns an error instead of throwing when the write fails", async () => {
      mockPrisma.project.findUnique.mockResolvedValue({
        userId: "user-1",
        chartId: "c1",
        fabricId: "fabric-1",
      });
      mockPrisma.project.update.mockRejectedValueOnce(new Error("DB down"));
      vi.spyOn(console, "error").mockImplementation(() => {});

      const { unassignFabricFromProject } = await import("./pattern-dive-actions");
      const result = await unassignFabricFromProject("project-1");

      expect(result).toEqual({ success: false, error: "Failed to remove fabric" });
    });

    function mockProjectLosingFabric(saved: number) {
      mockPrisma.project.findUnique
        .mockResolvedValueOnce({ userId: "user-1", chartId: "c1", fabricId: "fabric-1" })
        .mockResolvedValueOnce(
          createMockProjectForNeeds({
            projectThreads: [
              {
                ...createMockProjectForNeeds().projectThreads[0],
                quantityRequired: saved,
              },
            ],
          }),
        );
      mockPrisma.projectThread.updateMany.mockResolvedValue({ count: 1 });
    }

    it("unlinks the fabric first, then reworks inside the same transaction", async () => {
      mockPrisma.project.findUnique.mockResolvedValueOnce({
        userId: "user-1",
        chartId: "c1",
        fabricId: "fabric-1",
      });
      const tx = createNeedsReworkTx();
      mockTransaction(mockPrisma, tx);

      const { unassignFabricFromProject } = await import("./pattern-dive-actions");
      await unassignFabricFromProject("project-1");

      expectReworkAfter(tx.project.update, tx);
    });

    it("reworks the project's calculated needs at the no-fabric default", async () => {
      mockProjectLosingFabric(10);

      const { revalidatePath } = await import("next/cache");
      const { unassignFabricFromProject } = await import("./pattern-dive-actions");
      const result = await unassignFabricFromProject("project-1");

      expect(result).toEqual({ success: true });
      expect(mockPrisma.projectThread.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ["pt-1"] } },
        data: { quantityRequired: 13 },
      });
      expect(revalidatePath).toHaveBeenCalledWith("/shopping");
    });

    it("unassignFabricFromProject calls revalidateTag('stats') after unlinking", async () => {
      mockProjectLosingFabric(10);

      const { revalidateTag } = await import("next/cache");
      const { unassignFabricFromProject } = await import("./pattern-dive-actions");
      await unassignFabricFromProject("project-1");

      expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
    });

    it("unassignFabricFromProject does not invalidate stats for another user's project", async () => {
      mockPrisma.project.findUnique.mockResolvedValue({
        userId: "other-user",
        chartId: "c1",
        fabricId: "fabric-1",
      });

      const { revalidateTag } = await import("next/cache");
      const { unassignFabricFromProject } = await import("./pattern-dive-actions");
      await unassignFabricFromProject("project-1");

      expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
    });
  });
});
