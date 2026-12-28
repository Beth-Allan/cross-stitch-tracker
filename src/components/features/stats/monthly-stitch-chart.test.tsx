import { render, screen, fireEvent, waitFor } from "@/__tests__/test-utils";
import { describe, it, expect, vi } from "vitest";
import { startTransition, type ReactNode } from "react";
import type { MonthlyTotal } from "@/types/stats";

// Mock recharts
vi.mock("recharts", () => ({
  BarChart: ({ children }: { children: ReactNode }) => (
    <div data-testid="bar-chart">{children}</div>
  ),
  Bar: ({
    children,
    dataKey,
    onClick,
  }: {
    children: ReactNode;
    dataKey: string;
    onClick?: (data: { payload?: Record<string, unknown> }) => void;
  }) => (
    <div
      data-testid="bar"
      data-key={dataKey}
      onClick={() => onClick?.({ payload: { month: "Jan", totalStitches: 5000, year: 2026 } })}
    >
      {children}
    </div>
  ),
  XAxis: ({ dataKey }: { dataKey?: string }) => <div data-testid="x-axis" data-key={dataKey} />,
  YAxis: () => <div data-testid="y-axis" />,
  Cell: ({ fill, cursor }: { fill: string; cursor?: string }) => (
    <div data-testid="cell" data-fill={fill} data-cursor={cursor} />
  ),
  ResponsiveContainer: ({ children }: { children: ReactNode }) => (
    <div data-testid="responsive-container">{children}</div>
  ),
}));

// Mock chart UI components
vi.mock("@/components/ui/chart", () => ({
  ChartContainer: ({
    children,
    config,
  }: {
    children: ReactNode;
    config: Record<string, unknown>;
    className?: string;
  }) => (
    <div data-testid="chart-container" data-config-keys={Object.keys(config).join(",")}>
      {children}
    </div>
  ),
  ChartTooltip: () => <div data-testid="chart-tooltip" />,
  ChartTooltipContent: () => <div data-testid="chart-tooltip-content" />,
}));

// Mock server actions
const mockFetchMonthlyTotals = vi.fn();
const mockFetchDailyBreakdown = vi.fn();
vi.mock("@/lib/actions/stats-actions", () => ({
  fetchMonthlyTotals: (...args: unknown[]) => mockFetchMonthlyTotals(...args),
  fetchDailyBreakdown: (...args: unknown[]) => mockFetchDailyBreakdown(...args),
}));

// Mock MonthlyDrillDown
vi.mock("./monthly-drill-down", () => ({
  MonthlyDrillDown: ({
    isExpanded,
    monthLabel,
  }: {
    isExpanded: boolean;
    isLoading: boolean;
    monthLabel: string;
    entries: unknown[];
    year: number;
    totalStitches: number;
  }) =>
    isExpanded ? (
      <div data-testid="drill-down">Drill down: {monthLabel}</div>
    ) : (
      <div data-testid="drill-down-collapsed" />
    ),
}));

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const mockMonthlyData: MonthlyTotal[] = MONTHS.map((month) => ({
  month,
  totalStitches: month === "Jan" ? 5000 : month === "Feb" ? 3000 : 0,
  year: 2026,
}));

const emptyMonthlyData: MonthlyTotal[] = MONTHS.map((month) => ({
  month,
  totalStitches: 0,
  year: 2026,
}));

// Dynamic import after mocks
const { MonthlyStitchChart } = await import("./monthly-stitch-chart");

describe("MonthlyStitchChart", () => {
  it("renders 12 bars (one per month) via Recharts BarChart", () => {
    render(
      <MonthlyStitchChart
        data={mockMonthlyData}
        initialYear={2026}
        firstYear={2024}
        lastYear={2027}
      />,
    );

    expect(screen.getByTestId("bar-chart")).toBeInTheDocument();
    const cells = screen.getAllByTestId("cell");
    expect(cells).toHaveLength(12);
  });

  it('shows "Monthly Stitches — {year}" heading with year value', () => {
    render(
      <MonthlyStitchChart
        data={mockMonthlyData}
        initialYear={2026}
        firstYear={2024}
        lastYear={2027}
      />,
    );

    expect(screen.getByText(/Monthly Stitches/)).toBeInTheDocument();
    expect(screen.getByText(/2026/)).toBeInTheDocument();
  });

  it("previous year button calls fetchMonthlyTotals with year-1", async () => {
    const newYearData = MONTHS.map((month) => ({
      month,
      totalStitches: 1000,
      year: 2025,
    }));
    mockFetchMonthlyTotals.mockResolvedValue({ success: true, data: newYearData });

    render(
      <MonthlyStitchChart
        data={mockMonthlyData}
        initialYear={2026}
        firstYear={2024}
        lastYear={2027}
      />,
    );

    const prevButton = screen.getByLabelText("Previous year");
    fireEvent.click(prevButton);

    await waitFor(() => {
      expect(mockFetchMonthlyTotals).toHaveBeenCalledWith(2025);
    });
  });

  it("next year button calls fetchMonthlyTotals with year+1", async () => {
    const newYearData = MONTHS.map((month) => ({
      month,
      totalStitches: 2000,
      year: 2027,
    }));
    mockFetchMonthlyTotals.mockResolvedValue({ success: true, data: newYearData });

    render(
      <MonthlyStitchChart
        data={mockMonthlyData}
        initialYear={2026}
        firstYear={2024}
        lastYear={2027}
      />,
    );

    const nextButton = screen.getByLabelText("Next year");
    fireEvent.click(nextButton);

    await waitFor(() => {
      expect(mockFetchMonthlyTotals).toHaveBeenCalledWith(2027);
    });
  });

  it("clicking a non-zero bar calls fetchDailyBreakdown and shows drill-down", async () => {
    mockFetchDailyBreakdown.mockResolvedValue({
      success: true,
      data: [
        {
          date: "2026-01-15",
          projectId: "p1",
          chartId: "c1",
          projectName: "Test",
          stitchCount: 100,
        },
      ],
    });

    render(
      <MonthlyStitchChart
        data={mockMonthlyData}
        initialYear={2026}
        firstYear={2024}
        lastYear={2027}
      />,
    );

    // Click the bar (mocked to fire at index 0 which is January with 5000 stitches)
    const bar = screen.getByTestId("bar");
    fireEvent.click(bar);

    await waitFor(() => {
      expect(mockFetchDailyBreakdown).toHaveBeenCalledWith(1, 2026);
    });

    await waitFor(() => {
      expect(screen.getByTestId("drill-down")).toBeInTheDocument();
    });
  });

  it("clicking same bar again collapses drill-down", async () => {
    mockFetchDailyBreakdown.mockResolvedValue({
      success: true,
      data: [
        {
          date: "2026-01-15",
          projectId: "p1",
          chartId: "c1",
          projectName: "Test",
          stitchCount: 100,
        },
      ],
    });

    render(
      <MonthlyStitchChart
        data={mockMonthlyData}
        initialYear={2026}
        firstYear={2024}
        lastYear={2027}
      />,
    );

    const bar = screen.getByTestId("bar");

    // First click - expand
    fireEvent.click(bar);
    await waitFor(() => {
      expect(screen.getByTestId("drill-down")).toBeInTheDocument();
    });

    // Second click - collapse
    fireEvent.click(bar);
    await waitFor(() => {
      expect(screen.getByTestId("drill-down-collapsed")).toBeInTheDocument();
    });
  });

  it('empty year shows "No stitching data for {year}" state', () => {
    render(
      <MonthlyStitchChart
        data={emptyMonthlyData}
        initialYear={2026}
        firstYear={2024}
        lastYear={2027}
      />,
    );

    expect(screen.getByText("No stitching data for 2026")).toBeInTheDocument();
    expect(screen.queryByTestId("chart-container")).not.toBeInTheDocument();
  });

  it("stops at the first and last years it is given", () => {
    const { rerender } = render(
      <MonthlyStitchChart
        data={mockMonthlyData}
        initialYear={2026}
        firstYear={2025}
        lastYear={2026}
      />,
    );
    expect(screen.getByLabelText("Previous year")).toBeEnabled();
    expect(screen.getByLabelText("Next year")).toBeDisabled();

    rerender(
      <MonthlyStitchChart
        data={mockMonthlyData}
        initialYear={2026}
        firstYear={2026}
        lastYear={2027}
      />,
    );
    expect(screen.getByLabelText("Previous year")).toBeDisabled();
    expect(screen.getByLabelText("Next year")).toBeEnabled();
  });

  it("stops going back once the first year is on screen", async () => {
    mockFetchMonthlyTotals.mockResolvedValue({ success: true, data: emptyMonthlyData });
    render(
      <MonthlyStitchChart
        data={mockMonthlyData}
        initialYear={2026}
        firstYear={2025}
        lastYear={2026}
      />,
    );

    fireEvent.click(screen.getByLabelText("Previous year"));

    await screen.findByText("No stitching data for 2025");
    await waitFor(() => expect(screen.getByLabelText("Next year")).toBeEnabled());
    expect(screen.getByLabelText("Previous year")).toBeDisabled();
  });

  it('year nav buttons have aria-label "Previous year" and "Next year"', () => {
    render(
      <MonthlyStitchChart
        data={mockMonthlyData}
        initialYear={2026}
        firstYear={2024}
        lastYear={2027}
      />,
    );

    expect(screen.getByLabelText("Previous year")).toBeInTheDocument();
    expect(screen.getByLabelText("Next year")).toBeInTheDocument();
  });

  it("stays on the year she went to when the page is sent again with the same totals", async () => {
    mockFetchMonthlyTotals.mockResolvedValue({ success: true, data: emptyMonthlyData });
    const chart = () => (
      <MonthlyStitchChart
        data={mockMonthlyData.map((month) => ({ ...month }))}
        initialYear={2026}
        firstYear={2024}
        lastYear={2026}
      />
    );
    const { rerender } = render(chart());
    fireEvent.click(screen.getByLabelText("Previous year"));
    expect(await screen.findByText("No stitching data for 2025")).toBeInTheDocument();

    rerender(chart());

    expect(screen.getByText("No stitching data for 2025")).toBeInTheDocument();
  });

  it("adds a session logged to the year on screen when the page is sent again", async () => {
    mockFetchMonthlyTotals.mockResolvedValue({ success: true, data: emptyMonthlyData });
    const chart = () => (
      <MonthlyStitchChart
        data={mockMonthlyData.map((month) => ({ ...month }))}
        initialYear={2026}
        firstYear={2024}
        lastYear={2026}
      />
    );
    const { rerender } = render(chart());
    fireEvent.click(screen.getByLabelText("Previous year"));
    expect(await screen.findByText("No stitching data for 2025")).toBeInTheDocument();

    mockFetchMonthlyTotals.mockResolvedValue({ success: true, data: mockMonthlyData });
    rerender(chart());

    expect(await screen.findByTestId("bar-chart")).toBeInTheDocument();
    expect(mockFetchMonthlyTotals).toHaveBeenLastCalledWith(2025);
    expect(screen.getByRole("heading", { name: /2025/ })).toBeInTheDocument();
  });

  it("leaves an open month open when the page is sent again with the same totals", async () => {
    const totals = () => mockMonthlyData.map((month) => ({ ...month }));
    mockFetchMonthlyTotals.mockReset();
    mockFetchMonthlyTotals.mockImplementation(async () => ({ success: true, data: totals() }));
    mockFetchDailyBreakdown.mockResolvedValue({ success: true, data: [] });
    const chart = () => (
      <MonthlyStitchChart data={totals()} initialYear={2026} firstYear={2024} lastYear={2026} />
    );
    const { rerender } = render(chart());
    fireEvent.click(screen.getByLabelText("Previous year"));
    await screen.findByRole("heading", { name: /2025/ });
    fireEvent.click(screen.getAllByTestId("bar")[0]);
    expect(await screen.findByTestId("drill-down")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText("Previous year")).toBeEnabled());

    rerender(chart());
    await waitFor(() => expect(mockFetchMonthlyTotals).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.getByLabelText("Previous year")).toBeEnabled());

    expect(screen.getByTestId("drill-down")).toBeInTheDocument();
  });

  it("asks again after a year loads, when the page was sent again while it was loading", async () => {
    let finishLoading!: (result: { success: true; data: MonthlyTotal[] }) => void;
    mockFetchMonthlyTotals.mockReset();
    mockFetchMonthlyTotals.mockReturnValueOnce(
      new Promise((resolve) => {
        finishLoading = resolve;
      }),
    );
    mockFetchMonthlyTotals.mockResolvedValue({ success: true, data: mockMonthlyData });
    const chart = () => (
      <MonthlyStitchChart
        data={emptyMonthlyData.map((month) => ({ ...month }))}
        initialYear={2026}
        firstYear={2024}
        lastYear={2026}
      />
    );
    const { rerender } = render(chart());
    fireEvent.click(screen.getByLabelText("Previous year"));

    rerender(chart());
    expect(mockFetchMonthlyTotals).toHaveBeenCalledTimes(1);
    finishLoading({ success: true, data: emptyMonthlyData });

    expect(await screen.findByTestId("bar-chart")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /2025/ })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText("Next year")).toBeEnabled());
    expect(mockFetchMonthlyTotals.mock.calls).toEqual([[2025], [2025]]);
  });

  it("asks again after a month's days load, when the page was sent again while they were loading", async () => {
    let finishLoading!: (result: { success: true; data: [] }) => void;
    mockFetchMonthlyTotals.mockReset();
    mockFetchMonthlyTotals.mockResolvedValueOnce({ success: true, data: mockMonthlyData });
    mockFetchMonthlyTotals.mockResolvedValue({ success: true, data: emptyMonthlyData });
    mockFetchDailyBreakdown.mockReturnValueOnce(
      new Promise((resolve) => {
        finishLoading = resolve;
      }),
    );
    const chart = () => (
      <MonthlyStitchChart
        data={mockMonthlyData.map((month) => ({ ...month }))}
        initialYear={2026}
        firstYear={2024}
        lastYear={2026}
      />
    );
    const { rerender } = render(chart());
    fireEvent.click(screen.getByLabelText("Previous year"));
    await screen.findByRole("heading", { name: /2025/ });
    await waitFor(() => expect(screen.getByLabelText("Previous year")).toBeEnabled());
    fireEvent.click(screen.getByTestId("bar"));

    rerender(chart());
    expect(mockFetchMonthlyTotals).toHaveBeenCalledTimes(1);
    finishLoading({ success: true, data: [] });

    expect(await screen.findByText("No stitching data for 2025")).toBeInTheDocument();
    expect(mockFetchMonthlyTotals.mock.calls).toEqual([[2025], [2025]]);
  });

  it("asks again after a year loads, when the page was sent with new totals while it was loading", async () => {
    let finishLoading!: (result: { success: true; data: MonthlyTotal[] }) => void;
    mockFetchMonthlyTotals.mockReset();
    mockFetchMonthlyTotals.mockReturnValueOnce(
      new Promise((resolve) => {
        finishLoading = resolve;
      }),
    );
    mockFetchMonthlyTotals.mockResolvedValue({ success: true, data: mockMonthlyData });
    const chart = (data: MonthlyTotal[]) => (
      <MonthlyStitchChart data={data} initialYear={2026} firstYear={2024} lastYear={2026} />
    );
    const { rerender } = render(chart(emptyMonthlyData));
    fireEvent.click(screen.getByLabelText("Previous year"));

    rerender(chart(mockMonthlyData));
    finishLoading({ success: true, data: emptyMonthlyData });

    await waitFor(() => expect(mockFetchMonthlyTotals.mock.calls).toEqual([[2025], [2025]]));
    expect(await screen.findByRole("heading", { name: /2025/ })).toBeInTheDocument();
    expect(await screen.findByTestId("bar-chart")).toBeInTheDocument();
  });

  it("keeps new totals for the opening year when an older load of it finishes after them", async () => {
    let finishLoading!: (result: { success: true; data: MonthlyTotal[] }) => void;
    mockFetchMonthlyTotals.mockReset();
    mockFetchMonthlyTotals.mockResolvedValueOnce({ success: true, data: emptyMonthlyData });
    mockFetchMonthlyTotals.mockReturnValueOnce(
      new Promise((resolve) => {
        finishLoading = resolve;
      }),
    );
    mockFetchMonthlyTotals.mockResolvedValue({ success: true, data: mockMonthlyData });
    const chart = (data: MonthlyTotal[]) => (
      <MonthlyStitchChart data={data} initialYear={2026} firstYear={2024} lastYear={2026} />
    );
    const { rerender } = render(chart(emptyMonthlyData));
    fireEvent.click(screen.getByLabelText("Previous year"));
    await screen.findByText("No stitching data for 2025");
    await waitFor(() => expect(screen.getByLabelText("Next year")).toBeEnabled());
    fireEvent.click(screen.getByLabelText("Next year"));

    rerender(chart(mockMonthlyData));
    finishLoading({ success: true, data: emptyMonthlyData });

    await waitFor(() =>
      expect(mockFetchMonthlyTotals.mock.calls).toEqual([[2025], [2026], [2026]]),
    );
    expect(await screen.findByTestId("bar-chart")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /2026/ })).toBeInTheDocument();
  });

  it("keeps those new totals when the page is sent once more just as the load ends", async () => {
    let finishLoading!: (result: { success: true; data: MonthlyTotal[] }) => void;
    mockFetchMonthlyTotals.mockReset();
    mockFetchMonthlyTotals.mockResolvedValueOnce({ success: true, data: emptyMonthlyData });
    mockFetchMonthlyTotals.mockReturnValueOnce(
      new Promise((resolve) => {
        finishLoading = resolve;
      }),
    );
    mockFetchMonthlyTotals.mockResolvedValue({ success: true, data: mockMonthlyData });
    const chart = (data: MonthlyTotal[]) => (
      <MonthlyStitchChart data={data} initialYear={2026} firstYear={2024} lastYear={2026} />
    );
    const newTotals = () => mockMonthlyData.map((month) => ({ ...month }));
    const { rerender } = render(chart(emptyMonthlyData));
    fireEvent.click(screen.getByLabelText("Previous year"));
    await screen.findByText("No stitching data for 2025");
    await waitFor(() => expect(screen.getByLabelText("Next year")).toBeEnabled());
    fireEvent.click(screen.getByLabelText("Next year"));

    rerender(chart(newTotals()));
    // React holds a transition started during a load and shows it as the load ends
    startTransition(() => rerender(chart(newTotals())));
    finishLoading({ success: true, data: emptyMonthlyData });

    await waitFor(() => expect(mockFetchMonthlyTotals).toHaveBeenCalledTimes(3));
    expect(await screen.findByTestId("bar-chart")).toBeInTheDocument();
  });

  it("stays on the opening year when new totals for it arrive just as another year loads", async () => {
    let finishLoading!: (result: { success: true; data: MonthlyTotal[] }) => void;
    mockFetchMonthlyTotals.mockReset();
    mockFetchMonthlyTotals.mockReturnValueOnce(
      new Promise((resolve) => {
        finishLoading = resolve;
      }),
    );
    // Totals that differ from the first load's, so asking again would move the chart to 2025
    mockFetchMonthlyTotals.mockResolvedValue({ success: true, data: mockMonthlyData });
    const chart = (data: MonthlyTotal[]) => (
      <MonthlyStitchChart data={data} initialYear={2026} firstYear={2024} lastYear={2026} />
    );
    const { rerender } = render(chart(emptyMonthlyData));
    fireEvent.click(screen.getByLabelText("Previous year"));

    rerender(chart(emptyMonthlyData.map((month) => ({ ...month }))));
    startTransition(() => rerender(chart(mockMonthlyData)));
    finishLoading({ success: true, data: emptyMonthlyData });

    expect(await screen.findByTestId("bar-chart")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText("Previous year")).toBeEnabled());
    expect(screen.getByRole("heading", { name: /2026/ })).toBeInTheDocument();
    expect(mockFetchMonthlyTotals.mock.calls).toEqual([[2025]]);
  });
});
