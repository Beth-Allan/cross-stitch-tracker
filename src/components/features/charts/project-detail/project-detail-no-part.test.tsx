import { beforeEach, describe, expect, it, vi } from "vitest";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { render, screen, userEvent, within } from "@/__tests__/test-utils";
import { createMockChartWithRelations, createMockPart } from "@/__tests__/mocks";
import type { SessionPartStitches, StitchSessionRow } from "@/types/session";
import { ProjectDetailPage } from "./project-detail-page";

vi.mock("@/lib/actions/shared-project-actions", () => ({}));
vi.mock("@/lib/actions/storage/chart-file-actions", () => ({}));
vi.mock("@/lib/actions/storage/upload-actions", () => ({}));
vi.mock("@/lib/actions/supply-actions", () => ({}));
vi.mock("@/lib/actions/part-actions", () => ({}));
vi.mock("@/lib/actions/session-actions", () => ({}));
vi.mock("@/lib/actions/chart-actions", () => ({}));
vi.mock("@/components/features/stats/record-celebration", () => ({ fireCelebration: vi.fn() }));
vi.mock("./project-detail-hero", () => ({ ProjectDetailHero: () => null }));
vi.mock("./supplies-tab", () => ({ SuppliesTab: () => null }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const PARTS = [
  createMockPart({ id: "mar", name: "March" }),
  createMockPart({ id: "apr", name: "April" }),
];

function session(
  day: string,
  stitchCount: number,
  parts: SessionPartStitches[] = [],
): StitchSessionRow {
  return {
    id: day,
    projectId: "proj-1",
    projectName: "Twelve Months",
    date: new Date(day),
    stitchCount,
    timeSpentMinutes: null,
    photoKey: null,
    createdAt: new Date(day),
    parts,
  };
}

const NONE = session("2026-12-28", 1150);
const PARTLY = session("2026-12-21", 230, [{ partId: "mar", stitches: 150 }]);
const WHOLLY = session("2026-12-14", 210, [
  { partId: "mar", stitches: 110 },
  { partId: "apr", stitches: 100 },
]);

function page(sessions: StitchSessionRow[] | null, parts = PARTS) {
  return (
    <ProjectDetailPage
      chart={createMockChartWithRelations({
        name: "Twelve Months",
        project: { id: "proj-1", status: "IN_PROGRESS", parts, startingStitches: 3000 },
      })}
      imageUrls={{}}
      supplies={{ threads: [], beads: [], specialty: [] }}
      sessions={sessions}
      sessionStats={null}
      activeProjects={[]}
    />
  );
}

const renderPage = (...args: Parameters<typeof page>) =>
  render(page(...args), { wrapper: withNuqsTestingAdapter({ hasMemory: true }) });

const give = () => screen.getByRole("button", { name: "Give them to a part" });
/** The table's rows, without its header; the phone's cards repeat them. */
const listed = () =>
  within(screen.getByRole("table"))
    .getAllByRole("row")
    .slice(1)
    .map((row) => row.textContent?.match(/\w{3} \d+, \d{4}/)?.[0]);

beforeEach(() => {
  vi.clearAllMocks();
});

describe("the Parts card's line for stitches with no part", () => {
  it("counts a partly given session's rest, and leaves starting stitches out", () => {
    renderPage([NONE, PARTLY, WHOLLY]);

    expect(screen.getByText(/no part yet/)).toHaveTextContent(/^1,230 stitches have no part yet$/);
  });

  it("speaks of a single stitch as one", () => {
    renderPage([session("2026-12-28", 1)]);

    expect(screen.getByText(/no part yet/)).toHaveTextContent(/^1 stitch has no part yet$/);
    expect(screen.getByRole("button", { name: "Give it to a part" })).toBeInTheDocument();
  });

  it.each([
    ["every stitch has a part", [WHOLLY]],
    ["nothing is logged", []],
    ["the sessions could not load", null],
  ])("is left off when %s", (_, sessions) => {
    renderPage(sessions);

    expect(screen.getByRole("heading", { name: "Parts" })).toBeInTheDocument();
    expect(screen.queryByText(/no part yet/)).not.toBeInTheDocument();
  });

  it("is left off a project without parts, whose sessions are listed as before", async () => {
    renderPage([NONE, PARTLY], []);
    expect(screen.queryByText(/no part yet/)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("tab", { name: "Sessions" }));

    expect(screen.getByText("2 sessions logged")).toBeInTheDocument();
  });
});

describe("the list its button opens", () => {
  it("holds only the sessions with stitches for no part, none of them ticked", async () => {
    const user = userEvent.setup();
    renderPage([NONE, PARTLY, WHOLLY]);

    await user.click(give());

    expect(screen.getByRole("tab", { name: "Sessions" })).toHaveAttribute("data-active");
    expect(screen.getByRole("tab", { name: "Sessions" })).toHaveFocus();
    expect(screen.getByText(/^Showing the/)).toHaveTextContent(
      /^Showing the 2 with no part · Show all 3$/,
    );
    expect(listed()).toEqual(["Dec 28, 2026", "Dec 21, 2026"]);
    expect(screen.getAllByRole("button", { name: "Edit session" })).not.toHaveLength(0);

    await user.click(screen.getByRole("button", { name: "Select" }));
    expect(screen.getByText("0 selected")).toBeInTheDocument();
    expect(listed()).toHaveLength(2);
  });

  it("goes back to every session on Show all, and hands the keyboard on", async () => {
    const user = userEvent.setup();
    renderPage([NONE, PARTLY, WHOLLY]);
    await user.click(give());

    await user.click(screen.getByRole("button", { name: "Show all 3" }));

    expect(screen.getByText("3 sessions logged · 1 for no part")).toBeInTheDocument();
    expect(listed()).toHaveLength(3);
    expect(screen.getByRole("button", { name: "Select" })).toHaveFocus();
  });

  it("shows every session once none is left, and stays so when another is logged", async () => {
    const user = userEvent.setup();
    const { rerender } = renderPage([PARTLY, WHOLLY]);
    await user.click(give());
    const given = { ...PARTLY, parts: [{ partId: "mar", stitches: 230 }] };

    rerender(page([given, WHOLLY]));
    expect(screen.getByText("2 sessions logged")).toBeInTheDocument();
    expect(listed()).toHaveLength(2);

    rerender(page([NONE, given, WHOLLY]));
    expect(screen.getByText("3 sessions logged · 1 for no part")).toBeInTheDocument();
    expect(listed()).toHaveLength(3);
  });

  it("goes with the project's last part", async () => {
    const { rerender } = renderPage([NONE, PARTLY]);
    await userEvent.click(give());

    rerender(page([NONE, { ...PARTLY, parts: [] }], []));

    expect(screen.getByText("2 sessions logged")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Log Session" })).toBeInTheDocument();
  });

  it("is not what the Sessions tab opens by itself", async () => {
    renderPage([NONE, PARTLY, WHOLLY]);

    await userEvent.click(screen.getByRole("tab", { name: "Sessions" }));

    expect(listed()).toHaveLength(3);
  });
});
