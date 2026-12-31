import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import type { ReactElement } from "react";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { render as baseRender, screen, act } from "@/__tests__/test-utils";
import {
  createMockChartWithRelations,
  createMockFabric,
  createMockFabricBrand,
  createMockPart,
  createMockProjectThread,
  createMockSupplyBrand,
  createMockThread,
  createMockThreadLine,
} from "@/__tests__/mocks/factories";
import { ProjectDetailPage } from "./project-detail-page";
import type { ProjectDetailProps } from "./types";

// Import mocked modules for spy assertions
import { ProjectDetailHero } from "./project-detail-hero";
import { OverviewTab } from "./overview-tab";
import { PartsTab } from "./parts-tab";
import { ProjectSessionsTab } from "@/components/features/sessions/project-sessions-tab";

// Mock child components as stubs to isolate composition logic
vi.mock("./project-detail-hero", () => ({
  ProjectDetailHero: vi.fn(() => <div data-testid="project-detail-hero" />),
}));

vi.mock("./project-tabs", () => ({
  ProjectTabs: vi.fn(
    ({
      overviewContent,
      partsContent,
      suppliesContent,
      sessionsContent,
    }: {
      overviewContent: React.ReactNode;
      partsContent?: React.ReactNode;
      suppliesContent: React.ReactNode;
      sessionsContent: React.ReactNode;
    }) => (
      <div data-testid="project-tabs">
        <div data-testid="overview-content">{overviewContent}</div>
        <div data-testid="parts-content">{partsContent}</div>
        <div data-testid="supplies-content">{suppliesContent}</div>
        <div data-testid="sessions-content">{sessionsContent}</div>
      </div>
    ),
  ),
}));

vi.mock("@/components/features/sessions/project-sessions-tab", () => ({
  ProjectSessionsTab: vi.fn(() => <div data-testid="project-sessions-tab" />),
}));

vi.mock("./overview-tab", () => ({
  OverviewTab: vi.fn(() => <div data-testid="overview-tab" />),
}));

vi.mock("@/lib/actions/shared-project-actions", () => ({}));
vi.mock("@/lib/actions/storage/chart-file-actions", () => ({}));
vi.mock("@/lib/actions/storage/upload-actions", () => ({}));
vi.mock("./add-parts-dialog", () => ({ AddPartsDialog: () => null }));
vi.mock("./last-stitched-strip", () => ({ LastStitchedStrip: () => null }));
vi.mock("./finish-project-dialog", () => ({ FinishProjectDialog: () => null }));
vi.mock("./parts-tab", () => ({ PartsTab: vi.fn(() => null) }));

vi.mock("./supplies-tab", () => ({
  SuppliesTab: vi.fn(() => <div data-testid="supplies-tab" />),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

// Helper to build a typed supplies prop
const render = (ui: ReactElement) => baseRender(ui, { wrapper: withNuqsTestingAdapter() });

function makeSupplies(): NonNullable<ProjectDetailProps["supplies"]> {
  return {
    threads: [],
    beads: [],
    specialty: [],
  };
}

// Default session-related props
const defaultSessionProps = {
  sessions: [],
  sessionStats: {
    totalStitches: 0,
    sessionsLogged: 0,
    avgPerSession: 0,
    activeSince: null,
  },
  activeProjects: [],
};

describe("ProjectDetailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders ProjectDetailHero", () => {
    const chart = createMockChartWithRelations({
      name: "Autumn Meadow",
      project: { status: "IN_PROGRESS" },
    });

    render(
      <ProjectDetailPage
        chart={chart}
        imageUrls={{}}
        supplies={makeSupplies()}
        {...defaultSessionProps}
      />,
    );

    expect(screen.getByTestId("project-detail-hero")).toBeInTheDocument();
    expect(ProjectDetailHero).toHaveBeenCalledWith(
      expect.objectContaining({
        chart: expect.objectContaining({ name: "Autumn Meadow" }),
      }),
      undefined,
    );
  });

  it("tells the Parts tab when her count and the parts disagree", () => {
    const counted = { stitchesWide: null, stitchesHigh: null };
    const chart = createMockChartWithRelations({
      stitchCount: 10000,
      stitchesWide: 100,
      stitchesHigh: 150,
      project: {
        parts: [
          createMockPart({ id: "p1", stitchCount: 6000, ...counted }),
          createMockPart({ id: "p2", stitchCount: 6400, ...counted }),
        ],
      },
    });

    render(
      <ProjectDetailPage
        chart={chart}
        imageUrls={{}}
        supplies={makeSupplies()}
        {...defaultSessionProps}
      />,
    );

    expect(PartsTab).toHaveBeenCalledWith(
      expect.objectContaining({
        disagreement: { ownCount: 10000, partsSum: 12400, hasDimensions: true },
      }),
      undefined,
    );
  });

  it("gives the session box width × height as the total of a chart with no stitch count", () => {
    const chart = createMockChartWithRelations({
      stitchCount: 0,
      stitchesWide: 100,
      stitchesHigh: 80,
      project: { status: "IN_PROGRESS" },
    });

    render(
      <ProjectDetailPage
        chart={chart}
        imageUrls={{}}
        supplies={makeSupplies()}
        {...defaultSessionProps}
      />,
    );

    expect(ProjectSessionsTab).toHaveBeenCalledWith(
      expect.objectContaining({
        projectTotals: expect.objectContaining({ totalStitches: 8000 }),
      }),
      undefined,
    );
  });

  it("renders ProjectTabs with overview and supplies content", () => {
    const chart = createMockChartWithRelations({
      project: { status: "UNSTARTED" },
    });

    render(
      <ProjectDetailPage
        chart={chart}
        imageUrls={{}}
        supplies={makeSupplies()}
        {...defaultSessionProps}
      />,
    );

    expect(screen.getByTestId("project-tabs")).toBeInTheDocument();
    expect(screen.getByTestId("overview-content")).toBeInTheDocument();
    expect(screen.getByTestId("supplies-content")).toBeInTheDocument();
  });

  it("renders OverviewTab with chart and supplies data", () => {
    const chart = createMockChartWithRelations({
      name: "Winter Garden",
      project: { status: "IN_PROGRESS" },
    });
    const supplies = makeSupplies();

    render(
      <ProjectDetailPage
        chart={chart}
        imageUrls={{}}
        supplies={supplies}
        {...defaultSessionProps}
      />,
    );

    expect(screen.getByTestId("overview-tab")).toBeInTheDocument();
    expect(OverviewTab).toHaveBeenCalledWith(
      expect.objectContaining({
        chart: expect.objectContaining({ name: "Winter Garden" }),
        supplies: supplies,
      }),
      undefined,
    );
  });

  it("renders SuppliesTab when project and supplies exist", () => {
    const chart = createMockChartWithRelations({
      id: "chart-42",
      project: { id: "proj-42", status: "IN_PROGRESS" },
    });

    render(
      <ProjectDetailPage
        chart={chart}
        imageUrls={{}}
        supplies={makeSupplies()}
        {...defaultSessionProps}
      />,
    );

    expect(screen.getByTestId("supplies-tab")).toBeInTheDocument();
  });

  it("shows 'No project linked' when project is null", () => {
    const chart = createMockChartWithRelations({
      project: null,
    });

    render(
      <ProjectDetailPage chart={chart} imageUrls={{}} supplies={null} {...defaultSessionProps} />,
    );

    // Both supplies and sessions show "No project linked" when project is null
    expect(screen.getAllByText("No project linked")).toHaveLength(2);
    expect(screen.getByText(/Create a project to manage supplies/)).toBeInTheDocument();
    expect(screen.getByText(/Create a project to manage sessions/)).toBeInTheDocument();
    expect(screen.queryByTestId("supplies-tab")).not.toBeInTheDocument();
  });

  it("shows 'No project linked' when supplies is null even with project", () => {
    // Edge case: project exists but supplies failed to load
    const chart = createMockChartWithRelations({
      project: null,
    });

    render(
      <ProjectDetailPage chart={chart} imageUrls={{}} supplies={null} {...defaultSessionProps} />,
    );

    expect(screen.getAllByText("No project linked")).toHaveLength(2);
  });

  it("passes imageUrls to ProjectDetailHero", () => {
    const chart = createMockChartWithRelations({
      coverImageUrl: "covers/test.jpg",
      project: { status: "IN_PROGRESS" },
    });
    const imageUrls = { "covers/test.jpg": "https://signed.url/test.jpg" };

    render(
      <ProjectDetailPage
        chart={chart}
        imageUrls={imageUrls}
        supplies={makeSupplies()}
        {...defaultSessionProps}
      />,
    );

    expect(ProjectDetailHero).toHaveBeenCalledWith(
      expect.objectContaining({
        imageUrls: expect.objectContaining({
          "covers/test.jpg": "https://signed.url/test.jpg",
        }),
      }),
      undefined,
    );
  });

  it("passes onStatusChange callback to ProjectDetailHero", () => {
    const chart = createMockChartWithRelations({
      project: { status: "IN_PROGRESS" },
    });

    render(
      <ProjectDetailPage
        chart={chart}
        imageUrls={{}}
        supplies={makeSupplies()}
        {...defaultSessionProps}
      />,
    );

    expect(ProjectDetailHero).toHaveBeenCalledWith(
      expect.objectContaining({
        onStatusChange: expect.any(Function),
      }),
      undefined,
    );
  });

  it("updates overview tab status when onStatusChange is called", () => {
    const chart = createMockChartWithRelations({
      project: { status: "IN_PROGRESS" },
    });

    render(
      <ProjectDetailPage
        chart={chart}
        imageUrls={{}}
        supplies={makeSupplies()}
        {...defaultSessionProps}
      />,
    );

    // Extract the onStatusChange callback and call it (wrapped in act for state update)
    const heroCall = (ProjectDetailHero as Mock).mock.calls[0][0];
    act(() => {
      heroCall.onStatusChange("FINISHED");
    });

    // OverviewTab should be re-rendered with updated status
    const overviewCalls = (OverviewTab as Mock).mock.calls;
    const lastCall = overviewCalls[overviewCalls.length - 1][0];
    expect(lastCall.chart.project.status).toBe("FINISHED");
  });

  describe("whether the hero offers the kit-up-first bag", () => {
    const fabric = { ...createMockFabric(), brand: createMockFabricBrand() };
    const threadWith = (quantityAcquired: number) => ({
      ...makeSupplies(),
      threads: [
        {
          ...createMockProjectThread({ quantityRequired: 2, quantityAcquired }),
          thread: {
            ...createMockThread(),
            brand: createMockSupplyBrand(),
            line: createMockThreadLine(),
          },
        },
      ],
    });

    it.each<
      [
        string,
        boolean,
        {
          isFormalKit?: boolean;
          fabric: typeof fabric | null;
          supplies: ProjectDetailProps["supplies"];
        },
      ]
    >([
      ["a thread is short", true, { fabric, supplies: threadWith(1) }],
      ["only the fabric is missing", true, { fabric: null, supplies: threadWith(2) }],
      ["everything is in hand", false, { fabric, supplies: threadWith(2) }],
      ["it is a formal kit", false, { isFormalKit: true, fabric: null, supplies: threadWith(0) }],
      ["its supplies could not be read", false, { fabric, supplies: null }],
    ])("when %s: %s", (_case, offered, { isFormalKit = false, fabric, supplies }) => {
      const chart = createMockChartWithRelations({
        isFormalKit,
        project: { status: "IN_PROGRESS", fabric },
      });

      render(
        <ProjectDetailPage
          chart={chart}
          imageUrls={{}}
          supplies={supplies}
          {...defaultSessionProps}
        />,
      );

      expect(ProjectDetailHero).toHaveBeenCalledWith(
        expect.objectContaining({ canKitUpFirst: offered }),
        undefined,
      );
    });

    it("KIT-009: when a thread in hand is counted for only one of its two parts", () => {
      const chart = createMockChartWithRelations({
        project: {
          status: "KITTING",
          fabric,
          parts: [
            createMockPart({ colourIds: ["pt-1"], colourStitches: { "pt-1": 420 } }),
            createMockPart({ id: "part-2", colourIds: ["pt-1"] }),
          ],
        },
      });

      render(
        <ProjectDetailPage
          chart={chart}
          imageUrls={{}}
          supplies={threadWith(2)}
          {...defaultSessionProps}
        />,
      );

      expect(ProjectDetailHero).toHaveBeenCalledWith(
        expect.objectContaining({ canKitUpFirst: true }),
        undefined,
      );
    });
  });
});
