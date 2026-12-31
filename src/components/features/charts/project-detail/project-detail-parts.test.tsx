import { beforeEach, describe, expect, it, vi } from "vitest";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { render, screen, userEvent } from "@/__tests__/test-utils";
import { createMockChartWithRelations, createMockPart } from "@/__tests__/mocks";
import { addParts, finishPart, finishProject } from "@/lib/actions/part-actions";
import type { PartData } from "@/types/chart";
import { ProjectDetailPage } from "./project-detail-page";

vi.mock("@/lib/actions/shared-project-actions", () => ({}));
vi.mock("@/lib/actions/storage/chart-file-actions", () => ({}));
vi.mock("@/lib/actions/storage/upload-actions", () => ({}));
vi.mock("@/lib/actions/supply-actions", () => ({}));
vi.mock("@/lib/actions/part-actions", () => ({
  addPart: vi.fn(),
  addParts: vi.fn(),
  finishPart: vi.fn(),
  finishParts: vi.fn(),
  finishProject: vi.fn(),
  removePart: vi.fn(),
  updatePart: vi.fn(),
}));
vi.mock("@/lib/actions/chart-actions", () => ({
  deleteChart: vi.fn(),
  updateChartStatus: vi.fn(),
}));
vi.mock("./hero-cover-banner", () => ({ HeroCoverBanner: () => null }));
vi.mock("./hero-status-badge", () => ({ HeroStatusBadge: () => null }));
vi.mock("./last-stitched-strip", () => ({ LastStitchedStrip: () => null }));
vi.mock("./overview-tab", () => ({
  OverviewTab: ({
    chart,
    partsCard,
  }: {
    chart: { project: { status: string } | null };
    partsCard: React.ReactNode;
  }) => (
    <>
      <p>Overview Content {chart.project?.status}</p>
      {partsCard}
    </>
  ),
}));
vi.mock("./supplies-tab", () => ({ SuppliesTab: () => null }));
vi.mock("@/components/features/sessions/project-sessions-tab", () => ({
  ProjectSessionsTab: () => null,
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

function page({
  isSAL = false,
  parts = [] as PartData[],
  partsExpected = null as number | null,
  stitchCount = 10000,
}) {
  return (
    <ProjectDetailPage
      chart={createMockChartWithRelations({
        isSAL,
        stitchCount,
        project: { parts, partsExpected },
      })}
      imageUrls={{}}
      supplies={{ threads: [], beads: [], specialty: [] }}
      sessions={[]}
      sessionStats={null}
      activeProjects={[]}
    />
  );
}

const wrapper = withNuqsTestingAdapter({ hasMemory: true });
const tabNames = () => screen.getAllByRole("tab").map((tab) => tab.textContent);

beforeEach(() => {
  vi.clearAllMocks();
});

describe("parts on a project's page", () => {
  it("leaves a project that is no SAL and has no parts with its three tabs", () => {
    render(page({}), { wrapper });
    expect(tabNames()).toEqual(["Overview", "Supplies", "Sessions"]);
  });

  it("gives a SAL with no parts the Parts tab and its empty state", async () => {
    render(page({ isSAL: true }), { wrapper });

    await userEvent.click(screen.getByRole("tab", { name: "Parts" }));
    expect(screen.getByText("No parts yet")).toBeInTheDocument();
  });

  it("gives any project with parts the Parts tab, and no Add parts in its menu", async () => {
    render(page({ parts: [createMockPart()] }), { wrapper });
    expect(tabNames()).toContain("Parts");

    await userEvent.click(screen.getByLabelText("Project actions"));
    await screen.findByRole("menuitem", { name: "Delete Project" });
    expect(screen.queryByRole("menuitem", { name: "Add parts" })).not.toBeInTheDocument();
  });

  it("hands the keyboard to the Parts tab from See all parts, which goes with the Overview", async () => {
    render(page({ parts: [createMockPart()] }), { wrapper });

    screen.getByRole("button", { name: "See all parts" }).focus();
    await userEvent.keyboard("{Enter}");

    expect(screen.queryByRole("button", { name: "See all parts" })).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Parts" })).toHaveFocus();
  });

  it("carries the number expected to the count and to Add parts", async () => {
    const { rerender } = render(page({ isSAL: true, partsExpected: 7 }), { wrapper });

    await userEvent.click(screen.getByRole("tab", { name: "Parts" }));
    await userEvent.click(screen.getByRole("button", { name: "Add parts" }));
    expect(await screen.findByLabelText("How many")).toHaveValue(7);

    rerender(page({ isSAL: true, partsExpected: 7, parts: [createMockPart()] }));
    expect(screen.getByText("1 of 7 in")).toBeInTheDocument();
  });

  it("adds the first parts from the menu, then shows them with a note", async () => {
    vi.mocked(addParts).mockResolvedValue({ success: true });
    const { rerender } = render(page({}), { wrapper });

    await userEvent.click(screen.getByLabelText("Project actions"));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Add parts" }));
    await userEvent.click(await screen.findByRole("button", { name: /^Add \d+ parts$/ }));
    rerender(
      page({ parts: Array.from({ length: 12 }, (_, i) => createMockPart({ id: `part-${i}` })) }),
    );

    expect(await screen.findByRole("status")).toHaveTextContent("12 parts added.");
    expect(screen.getByRole("tab", { name: "Parts" })).toHaveAttribute("data-active");
  });

  it("does not bring the note back when one part goes and another is added", async () => {
    vi.mocked(addParts).mockResolvedValue({ success: true });
    const months = (count: number) =>
      Array.from({ length: count }, (_, i) => createMockPart({ id: `part-${i}` }));
    const { rerender } = render(page({}), { wrapper });
    await userEvent.click(screen.getByLabelText("Project actions"));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Add parts" }));
    await userEvent.click(await screen.findByRole("button", { name: /^Add \d+ parts$/ }));
    rerender(page({ parts: months(12) }));
    expect(await screen.findByRole("status")).toHaveTextContent("12 parts added.");

    rerender(page({ parts: months(11) }));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    rerender(page({ parts: months(12) }));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("tells the remove box the project's own figures", async () => {
    const parts = ["January", "February", "March"].map((name) =>
      createMockPart({ id: name, name, stitchCount: 1000 }),
    );
    render(page({ parts, stitchCount: 0 }), { wrapper });
    await userEvent.click(screen.getByRole("tab", { name: "Parts" }));
    await userEvent.click(screen.getByRole("button", { name: /^(\d+\s*)?March/ }));
    await userEvent.click(
      screen.getAllByRole("button", { name: "Remove part" }).find((button) => {
        return button.closest("[hidden]") === null;
      })!,
    );

    expect(await screen.findByRole("dialog")).toHaveTextContent("from 3,000 to 2,000 stitches");
  });

  it("shows the project finished once she takes the offer", async () => {
    vi.mocked(finishPart).mockResolvedValue({ success: true, projectOffer: { finishDate: null } });
    vi.mocked(finishProject).mockResolvedValue({ success: true });
    render(page({ parts: [createMockPart({ name: "March" })] }), { wrapper });
    await userEvent.click(screen.getByRole("tab", { name: "Parts" }));
    await userEvent.click(screen.getByRole("button", { name: /^(\d+\s*)?March/ }));
    await userEvent.click(screen.getByRole("button", { name: "Mark finished" }));
    await userEvent.click(screen.getByRole("button", { name: "Mark finished" }));
    await userEvent.click(await screen.findByRole("button", { name: "Mark project finished" }));

    await userEvent.click(await screen.findByRole("tab", { name: "Overview" }));
    expect(await screen.findByText("Overview Content FINISHED")).toBeInTheDocument();
  });

  it("still makes the offer when she has moved to another tab before the save returns", async () => {
    let answer = () => {};
    vi.mocked(finishPart).mockReturnValue(
      new Promise((resolve) => {
        answer = () => resolve({ success: true, projectOffer: { finishDate: null } });
      }),
    );
    render(page({ parts: [createMockPart({ name: "March" })] }), { wrapper });
    await userEvent.click(screen.getByRole("tab", { name: "Parts" }));
    await userEvent.click(screen.getByRole("button", { name: /^(\d+\s*)?March/ }));
    await userEvent.click(screen.getByRole("button", { name: "Mark finished" }));
    await userEvent.click(screen.getByRole("button", { name: "Mark finished" }));
    await userEvent.click(screen.getByRole("tab", { name: "Supplies" }));

    answer();

    expect(await screen.findByRole("dialog")).toHaveTextContent("Every part is finished");
  });
});
