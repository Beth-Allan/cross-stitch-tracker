import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, userEvent, waitFor, within } from "@/__tests__/test-utils";
import { toast } from "sonner";
import { SeriesDetail } from "./series-detail";
import {
  createMockDesigner,
  createMockSeriesWithStats,
  createMockSeriesChart,
} from "@/__tests__/mocks";
import type { SeriesDetail as SeriesDetailType } from "@/types/series";

const mockUpdateSeries = vi.fn();
const mockDeleteSeries = vi.fn();
const mockAddChartToSeries = vi.fn();
const mockRemoveChartFromSeries = vi.fn();
vi.mock("@/lib/actions/series-actions", () => ({
  updateSeries: (...args: unknown[]) => mockUpdateSeries(...args),
  deleteSeries: (...args: unknown[]) => mockDeleteSeries(...args),
  addChartToSeries: (...args: unknown[]) => mockAddChartToSeries(...args),
  removeChartFromSeries: (...args: unknown[]) => mockRemoveChartFromSeries(...args),
}));

vi.mock("@/lib/actions/designer-actions", () => ({ createDesigner: vi.fn() }));

const DESIGNERS = [createMockDesigner({ id: "d1", name: "Nora Corbett" })];

const mockPush = vi.fn();
const mockRefresh = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

function createSeriesDetail(overrides?: Partial<SeriesDetailType>): SeriesDetailType {
  return {
    ...createMockSeriesWithStats({
      id: "s1",
      name: "Mirabilia Fairies",
      designerId: "d1",
      designerName: "Nora Corbett",
      notes: "Beautiful fairy designs",
      totalCount: 15,
    }),
    charts: [
      createMockSeriesChart({
        id: "c1",
        name: "Autumn Fairy",
        stitchCount: 15000,
        stitchesWide: 150,
        stitchesHigh: 100,
        status: "IN_PROGRESS",
        stitchesCompleted: 5000,
      }),
      createMockSeriesChart({
        id: "c2",
        name: "Spring Garden",
        stitchCount: 8000,
        stitchesWide: 120,
        stitchesHigh: 80,
        status: "FINISHED",
        stitchesCompleted: 8000,
      }),
      createMockSeriesChart({
        id: "c3",
        name: "Winter Cottage",
        stitchCount: 45000,
        stitchesWide: 300,
        stitchesHigh: 150,
        status: null,
        stitchesCompleted: 0,
      }),
    ],
    progress: { ownedCount: 3, finishedCount: 1, totalCount: 15 },
    ...overrides,
  };
}

describe("SeriesDetail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders series name in heading", () => {
    render(
      <SeriesDetail
        series={createSeriesDetail()}
        designers={DESIGNERS}
        chartsToAdd={[]}
        imageUrls={{}}
      />,
    );
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).toHaveTextContent("Mirabilia Fairies");
  });

  it('renders "Back to Series" link pointing to /series', () => {
    render(
      <SeriesDetail
        series={createSeriesDetail()}
        designers={DESIGNERS}
        chartsToAdd={[]}
        imageUrls={{}}
      />,
    );
    const backLink = screen.getByRole("link", { name: /back to series/i });
    expect(backLink).toHaveAttribute("href", "/series");
  });

  it("renders progress bar and completion text", () => {
    render(
      <SeriesDetail
        series={createSeriesDetail()}
        designers={DESIGNERS}
        chartsToAdd={[]}
        imageUrls={{}}
      />,
    );
    expect(screen.getByText(/1 of 3 finished/)).toBeInTheDocument();
  });

  it("renders designer name as link to /designers/{id} when designerId is set", () => {
    render(
      <SeriesDetail
        series={createSeriesDetail()}
        designers={DESIGNERS}
        chartsToAdd={[]}
        imageUrls={{}}
      />,
    );
    const designerLink = screen.getByRole("link", { name: /nora corbett/i });
    expect(designerLink).toHaveAttribute("href", "/designers/d1");
  });

  it("hides designer line when designerId is null", () => {
    render(
      <SeriesDetail
        series={createSeriesDetail({ designerId: null, designerName: null })}
        designers={DESIGNERS}
        chartsToAdd={[]}
        imageUrls={{}}
      />,
    );
    expect(screen.queryByText(/^by /)).not.toBeInTheDocument();
  });

  it("renders chart rows with chart name and stitch count", () => {
    render(
      <SeriesDetail
        series={createSeriesDetail()}
        designers={DESIGNERS}
        chartsToAdd={[]}
        imageUrls={{}}
      />,
    );
    expect(screen.getByText("Autumn Fairy")).toBeInTheDocument();
    expect(screen.getByText("Spring Garden")).toBeInTheDocument();
    expect(screen.getByText("Winter Cottage")).toBeInTheDocument();
    expect(screen.getByText(/15,000 stitches/)).toBeInTheDocument();
  });

  it("chart rows link to /charts/{chartId}", () => {
    render(
      <SeriesDetail
        series={createSeriesDetail()}
        designers={DESIGNERS}
        chartsToAdd={[]}
        imageUrls={{}}
      />,
    );
    const autumnLink = screen.getByRole("link", { name: /autumn fairy/i });
    expect(autumnLink).toHaveAttribute("href", "/charts/c1");
    const springLink = screen.getByRole("link", { name: /spring garden/i });
    expect(springLink).toHaveAttribute("href", "/charts/c2");
  });

  it("chart rows show StatusBadge for charts with status", () => {
    render(
      <SeriesDetail
        series={createSeriesDetail()}
        designers={DESIGNERS}
        chartsToAdd={[]}
        imageUrls={{}}
      />,
    );
    expect(screen.getByText("Stitching")).toBeInTheDocument();
    const finishedElements = screen.getAllByText("Finished");
    expect(finishedElements.length).toBeGreaterThanOrEqual(1);
  });

  it("the pencil opens the series' details to edit, and saves them", async () => {
    const user = userEvent.setup();
    mockUpdateSeries.mockResolvedValue({ success: true, series: {} });

    render(
      <SeriesDetail
        series={createSeriesDetail()}
        designers={DESIGNERS}
        chartsToAdd={[]}
        imageUrls={{}}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Edit series" }));

    const total = await screen.findByLabelText(/total count/i);
    expect(total).toHaveValue(15);
    await user.clear(total);
    await user.type(total, "20");
    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(mockUpdateSeries).toHaveBeenCalledWith("s1", {
      name: "Mirabilia Fairies",
      totalCount: 20,
      designerId: "d1",
      notes: "Beautiful fairy designs",
    });
  });

  it("shows the series' notes, and no notes line when there are none", () => {
    const { rerender } = render(
      <SeriesDetail
        series={createSeriesDetail()}
        designers={DESIGNERS}
        chartsToAdd={[]}
        imageUrls={{}}
      />,
    );
    expect(screen.getByText("Beautiful fairy designs")).toBeInTheDocument();

    rerender(
      <SeriesDetail
        series={createSeriesDetail({ notes: null })}
        designers={DESIGNERS}
        chartsToAdd={[]}
        imageUrls={{}}
      />,
    );
    expect(screen.queryByText("Notes:")).not.toBeInTheDocument();
  });

  it("sort pills (Name, Stitches, Status) reorder chart list", async () => {
    const user = userEvent.setup();
    render(
      <SeriesDetail
        series={createSeriesDetail()}
        designers={DESIGNERS}
        chartsToAdd={[]}
        imageUrls={{}}
      />,
    );

    await user.click(screen.getByRole("button", { name: /^stitches$/i }));

    const chartLinks = screen
      .getAllByRole("link")
      .filter((link) => link.getAttribute("href")?.startsWith("/charts/"));

    expect(chartLinks[0].textContent).toContain("Spring Garden");
    expect(chartLinks[1].textContent).toContain("Autumn Fairy");
    expect(chartLinks[2].textContent).toContain("Winter Cottage");
  });

  it("delete button triggers DeleteConfirmationDialog, confirm calls deleteSeries", async () => {
    const user = userEvent.setup();
    mockDeleteSeries.mockResolvedValue({ success: true });

    render(
      <SeriesDetail
        series={createSeriesDetail()}
        designers={DESIGNERS}
        chartsToAdd={[]}
        imageUrls={{}}
      />,
    );

    await user.click(screen.getByLabelText("Delete series"));

    expect(screen.getByText("Delete Series?")).toBeInTheDocument();
    expect(screen.getByText(/will be unassigned from this series/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^delete$/i }));

    expect(mockDeleteSeries).toHaveBeenCalledWith("s1");
  });

  it('empty chart list shows "No charts in this series yet"', () => {
    render(
      <SeriesDetail
        series={createSeriesDetail({
          charts: [],
          progress: { ownedCount: 0, finishedCount: 0, totalCount: 15 },
        })}
        designers={DESIGNERS}
        chartsToAdd={[]}
        imageUrls={{}}
      />,
    );
    expect(screen.getByText("No charts in this series yet")).toBeInTheDocument();
  });

  it('renders "owned" line when totalCount is set', () => {
    render(
      <SeriesDetail
        series={createSeriesDetail()}
        designers={DESIGNERS}
        chartsToAdd={[]}
        imageUrls={{}}
      />,
    );
    expect(screen.getByText(/3 of 15 owned/)).toBeInTheDocument();
  });

  it("caps an over-logged chart's progress at 100%", () => {
    const series = createSeriesDetail({
      charts: [
        createMockSeriesChart({
          id: "c1",
          name: "Over-logged",
          stitchCount: 20000,
          stitchesWide: 200,
          stitchesHigh: 100,
          status: "IN_PROGRESS",
          stitchesCompleted: 27400,
        }),
      ],
      progress: { ownedCount: 1, finishedCount: 0, totalCount: 15 },
    });
    render(<SeriesDetail series={series} designers={DESIGNERS} chartsToAdd={[]} imageUrls={{}} />);

    expect(screen.getByText("100%")).toBeInTheDocument();
    expect(screen.queryByText("137%")).toBeNull();
  });

  it("shows the placeholder, not a broken picture, when a cover has no signed link", () => {
    const series = createSeriesDetail({
      charts: [
        createMockSeriesChart({ name: "Unsigned", coverThumbnailUrl: "covers/c1/thumb-a.webp" }),
      ],
    });
    render(<SeriesDetail series={series} designers={DESIGNERS} chartsToAdd={[]} imageUrls={{}} />);

    expect(screen.getByText("Unsigned")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("Add Chart opens a search of her other charts, and a click adds one to this series", async () => {
    mockAddChartToSeries.mockResolvedValue({ success: true });
    const user = userEvent.setup();
    render(
      <SeriesDetail
        series={createSeriesDetail()}
        designers={DESIGNERS}
        chartsToAdd={[{ id: "c9", name: "Summer Queen", seriesName: null }]}
        imageUrls={{}}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Add Chart" }));
    const box = await screen.findByRole("dialog", { name: "Add Chart to Series" });
    await user.click(within(box).getByRole("button", { name: "Summer Queen" }));

    expect(mockAddChartToSeries).toHaveBeenCalledWith("s1", "c9");
  });

  it("an empty series offers to add its first chart", async () => {
    const user = userEvent.setup();
    render(
      <SeriesDetail
        series={createSeriesDetail({
          charts: [],
          progress: { ownedCount: 0, finishedCount: 0, totalCount: null },
        })}
        designers={DESIGNERS}
        chartsToAdd={[]}
        imageUrls={{}}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Add your first chart" }));

    expect(await screen.findByRole("dialog", { name: "Add Chart to Series" })).toBeInTheDocument();
  });

  it("a chart is taken out only after she confirms, and is told apart from deleting it", async () => {
    mockRemoveChartFromSeries.mockResolvedValue({ success: true });
    const user = userEvent.setup();
    render(
      <SeriesDetail
        series={createSeriesDetail()}
        designers={DESIGNERS}
        chartsToAdd={[]}
        imageUrls={{}}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Remove Autumn Fairy from this series" }));
    const box = await screen.findByRole("dialog");
    expect(within(box).getByText(/chart itself won't be deleted/i)).toBeInTheDocument();
    expect(mockRemoveChartFromSeries).not.toHaveBeenCalled();

    await user.click(within(box).getByRole("button", { name: "Remove" }));

    expect(mockRemoveChartFromSeries).toHaveBeenCalledWith("s1", "c1");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it.each([
    [
      "is refused",
      () => Promise.resolve({ success: false, error: "Chart not found" }),
      "Chart not found",
    ],
    [
      "never answers",
      () => Promise.reject(new Error("offline")),
      "Couldn't remove the chart. Please try again.",
    ],
  ])("the box stays open and says why when a removal %s", async (_case, answer, message) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mockRemoveChartFromSeries.mockImplementation(answer);
    const user = userEvent.setup();
    render(
      <SeriesDetail
        series={createSeriesDetail()}
        designers={DESIGNERS}
        chartsToAdd={[]}
        imageUrls={{}}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Remove Autumn Fairy from this series" }));
    await user.click(await screen.findByRole("button", { name: "Remove" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(message));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
