import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, userEvent, waitFor } from "@/__tests__/test-utils";
import { toast } from "sonner";
import { AddChartDialog } from "./add-chart-dialog";
import type { ChartToAdd } from "@/types/series";

const mockAddChartToSeries = vi.fn();
vi.mock("@/lib/actions/series-actions", () => ({
  addChartToSeries: (...args: unknown[]) => mockAddChartToSeries(...args),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const CHARTS: ChartToAdd[] = [
  { id: "c1", name: "Autumn Fairy", seriesName: null },
  { id: "c2", name: "Queen Anne\u2019s Lace", seriesName: null },
  { id: "c3", name: "Santa of the Isles", seriesName: "Celtic Santas" },
];

function renderBox(charts = CHARTS) {
  const onOpenChange = vi.fn();
  render(<AddChartDialog open onOpenChange={onOpenChange} seriesId="s1" charts={charts} />);
  return { onOpenChange, user: userEvent.setup() };
}

describe("AddChartDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAddChartToSeries.mockResolvedValue({ success: true });
  });

  it("narrows the list as she types, reading a curly apostrophe as a straight one", async () => {
    const { user } = renderBox();

    await user.type(screen.getByRole("textbox", { name: "Search charts" }), " queen anne's");

    expect(screen.getByRole("button", { name: "Queen Anne\u2019s Lace" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Autumn Fairy" })).not.toBeInTheDocument();
  });

  it("stays open with her search kept, and marks the added chart where it stands", async () => {
    const { user, onOpenChange } = renderBox();
    const search = screen.getByRole("textbox", { name: "Search charts" });
    await user.type(search, "a");

    await user.click(screen.getByRole("button", { name: "Autumn Fairy" }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Added Autumn Fairy"));
    expect(mockAddChartToSeries).toHaveBeenCalledWith("s1", "c1");
    expect(screen.getByRole("button", { name: "Autumn Fairy Added" })).toBeInTheDocument();
    expect(search).toHaveValue("a");
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("a double-click adds one chart, even once the page's list has dropped it", async () => {
    const box = (charts: ChartToAdd[]) => (
      <AddChartDialog open onOpenChange={vi.fn()} seriesId="s1" charts={charts} />
    );
    const { rerender } = render(box(CHARTS));
    const user = userEvent.setup();

    await user.dblClick(screen.getByRole("button", { name: "Autumn Fairy" }));
    rerender(box(CHARTS.slice(1)));

    expect(mockAddChartToSeries).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole("button")[0]).toHaveAccessibleName("Autumn Fairy Added");
  });

  it("names the series a chart is in now, and says it moved", async () => {
    const { user } = renderBox();

    await user.click(screen.getByRole("button", { name: "Santa of the Isles in Celtic Santas" }));

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Moved Santa of the Isles from Celtic Santas"),
    );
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
      "Couldn't add the chart. Please try again.",
    ],
  ])("puts the chart back in the list when the save %s", async (_case, answer, message) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mockAddChartToSeries.mockImplementation(answer);
    const { user } = renderBox();

    await user.click(screen.getByRole("button", { name: "Autumn Fairy" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(message));
    expect(await screen.findByRole("button", { name: "Autumn Fairy" })).toBeInTheDocument();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("says when nothing matches her search", async () => {
    const { user } = renderBox();
    await user.type(screen.getByRole("textbox", { name: "Search charts" }), "zzz");
    expect(screen.getByText("No matching charts found")).toBeInTheDocument();
  });

  it("says so when every chart is already in the series", () => {
    renderBox([]);
    expect(screen.getByText("Every chart you have is already in this series.")).toBeInTheDocument();
  });
});
