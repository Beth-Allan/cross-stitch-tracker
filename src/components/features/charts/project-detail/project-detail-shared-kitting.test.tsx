import { describe, expect, it, vi } from "vitest";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { render, screen, userEvent, within } from "@/__tests__/test-utils";
import {
  createMockChartWithRelations,
  createMockFabric,
  createMockFabricBrand,
  createMockPart,
  createMockProjectThread,
  createMockSupplyBrand,
  createMockThread,
  createMockThreadLine,
} from "@/__tests__/mocks";
import type { PartData } from "@/types/chart";
import type { SharedProjects, SharedSupplyRow } from "@/types/shared-projects";

vi.mock("@/lib/actions/shared-project-actions", () => ({}));
vi.mock("@/lib/actions/storage/chart-file-actions", () => ({}));
vi.mock("@/lib/actions/storage/upload-actions", () => ({}));
vi.mock("@/lib/actions/shared-supply-actions", () => ({}));
vi.mock("@/lib/actions/supply-actions", () => ({}));
vi.mock("@/lib/actions/session-actions", () => ({}));
vi.mock("@/lib/actions/fabric-actions", () => ({}));
vi.mock("@/lib/actions/pattern-dive-actions", () => ({}));
vi.mock("@/lib/actions/part-actions", () => ({}));
vi.mock("@/lib/actions/chart-actions", () => ({}));
vi.mock("./hero-cover-banner", () => ({ HeroCoverBanner: () => null }));
vi.mock("./hero-status-badge", () => ({ HeroStatusBadge: () => null }));
vi.mock("./last-stitched-strip", () => ({ LastStitchedStrip: () => null }));
vi.mock("./chart-file-list", () => ({ ChartFileList: () => null }));
vi.mock("@/components/features/shared-projects/shared-projects-card", () => ({
  SharedProjectsCard: () => null,
}));
vi.mock("@/components/features/sessions/project-sessions-tab", () => ({
  ProjectSessionsTab: () => null,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const { ProjectDetailPage } = await import("./project-detail-page");

const TRIO = {
  id: "g1",
  name: "Day of the Dead Trio",
  projects: [
    { id: "p1", name: "Sugar Skull" },
    { id: "p2", name: "Guitar" },
  ],
} as SharedProjects;

const black = (figures: Partial<SharedSupplyRow>): SharedSupplyRow => ({
  kind: "thread",
  supplyId: "t1",
  brand: "DMC",
  code: "310",
  name: "Black",
  hexColor: "#000000",
  usedBy: "All 2",
  isUsed: true,
  workedOut: 2,
  typed: null,
  need: 2,
  mustChoose: false,
  joinedSince: [],
  have: 2,
  soFar: [],
  removing: { from: [], need: false, stitches: false, parts: false },
  ...figures,
});

/** The project's own line for black needs 1, with `ownHave` on it. */
function page({
  ownHave,
  sharedSupplies,
  parts = [],
}: {
  ownHave: number;
  sharedSupplies: SharedSupplyRow[];
  parts?: PartData[];
}) {
  render(
    <ProjectDetailPage
      chart={createMockChartWithRelations({
        isFormalKit: false,
        project: {
          id: "p1",
          groupId: "g1",
          status: "UNSTARTED",
          parts,
          partsExpected: parts.length || null,
          fabric: { ...createMockFabric(), brand: createMockFabricBrand() },
        },
      })}
      imageUrls={{}}
      supplies={{
        threads: [
          {
            ...createMockProjectThread({
              id: "line-1",
              stitchCount: 0,
              threadId: "t1",
              quantityRequired: 1,
              quantityAcquired: ownHave,
            }),
            thread: {
              ...createMockThread({ id: "t1" }),
              brand: createMockSupplyBrand(),
              line: createMockThreadLine(),
            },
          },
        ],
        beads: [],
        specialty: [],
      }}
      sessions={[]}
      sessionStats={null}
      activeProjects={[]}
      sharedWith={TRIO}
      sharedSupplies={sharedSupplies}
    />,
    { wrapper: withNuqsTestingAdapter({ hasMemory: true }) },
  );
}

const suppliesTick = () =>
  screen.getByText("1 item linked").parentElement!.querySelector(".lucide-check");
const kitUpFirst = () => screen.queryByRole("button", { name: "Kit up first" });

describe("the kitting marks on a shared project's own page", () => {
  it("are ready when the projects have enough between them, though none is on its own line", () => {
    page({ ownHave: 0, sharedSupplies: [black({ have: 2 })] });

    expect(suppliesTick()).toBeInTheDocument();
    expect(kitUpFirst()).not.toBeInTheDocument();
  });

  it.each([
    ["are short of what they all need", { have: 1 }],
    ["have a need that is unknown", { need: null, workedOut: null }],
    ["have a need that is only so far", { soFar: ["Guitar: 1 part not counted"] }],
  ])("wait while the projects %s, though its own line is in hand", (_, figures) => {
    page({ ownHave: 1, sharedSupplies: [black(figures)] });

    expect(suppliesTick()).not.toBeInTheDocument();
    expect(kitUpFirst()).toBeInTheDocument();
  });

  it("go by its own line while the shared list has not caught up with it", () => {
    page({ ownHave: 1, sharedSupplies: [] });

    expect(suppliesTick()).toBeInTheDocument();
  });

  it("are what removing a part warns of, whoever holds the skeins", async () => {
    const counted = ["January", "February"].map((name) =>
      createMockPart({
        id: name,
        name,
        colourIds: ["line-1"],
        colourStitches: { "line-1": 200 },
      }),
    );
    page({ ownHave: 0, sharedSupplies: [black({ have: 2 })], parts: counted });
    await userEvent.click(screen.getByRole("tab", { name: "Parts" }));
    const row = screen.getByRole("button", { name: /^\d+\s*January/ });
    await userEvent.click(row);
    const january = within(document.getElementById(row.getAttribute("aria-controls")!)!);
    await userEvent.click(january.getByRole("button", { name: "Remove part" }));

    expect(await screen.findByRole("dialog", { name: "Remove January?" })).toHaveTextContent(
      "skeins you have for it don't count as kitted until then",
    );
  });
});
