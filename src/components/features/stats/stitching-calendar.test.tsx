import { render, screen, fireEvent, waitFor } from "@/__tests__/test-utils";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { startTransition } from "react";
import { StitchingCalendar } from "./stitching-calendar";
import type { CalendarDayData } from "@/types/stats";

// Mock fetchCalendarMonth server action
vi.mock("@/lib/actions/stats-actions", () => ({
  fetchCalendarMonth: vi.fn(),
}));

// Mock next/link
vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...props
  }: {
    children: React.ReactNode;
    href: string;
    [key: string]: unknown;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

function createMockData(): CalendarDayData[] {
  return [
    {
      date: "2026-05-05",
      sessions: [
        { projectId: "p1", chartId: "c1", projectName: "Dragon Sampler", stitchCount: 198 },
      ],
    },
    {
      date: "2026-05-10",
      sessions: [
        { projectId: "p2", chartId: "c2", projectName: "Winter Village", stitchCount: 356 },
        { projectId: "p1", chartId: "c1", projectName: "Dragon Sampler", stitchCount: 120 },
      ],
    },
    {
      date: "2026-05-17",
      sessions: [
        { projectId: "p1", chartId: "c1", projectName: "Dragon Sampler", stitchCount: 245 },
      ],
    },
  ];
}

// Wide enough that no button in a test about something else is stopped
const OPEN_RANGE = { firstYear: 2020, lastMonth: { year: 2100, month: 12 } };

describe("StitchingCalendar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders 7 column headers (Mon through Sun)", () => {
    render(<StitchingCalendar data={[]} initialMonth={5} initialYear={2026} {...OPEN_RANGE} />);

    expect(screen.getByText("Mon")).toBeInTheDocument();
    expect(screen.getByText("Tue")).toBeInTheDocument();
    expect(screen.getByText("Wed")).toBeInTheDocument();
    expect(screen.getByText("Thu")).toBeInTheDocument();
    expect(screen.getByText("Fri")).toBeInTheDocument();
    expect(screen.getByText("Sat")).toBeInTheDocument();
    expect(screen.getByText("Sun")).toBeInTheDocument();
  });

  it("renders correct number of day cells for May 2026 (31 days + padding)", () => {
    render(<StitchingCalendar data={[]} initialMonth={5} initialYear={2026} {...OPEN_RANGE} />);

    // May 2026 starts on Friday (index 4 in Mon-start grid) => 4 padding cells + 31 day cells
    // Total cells should be 35 (5 rows × 7)
    // Check that day 1 and day 31 are rendered
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("31")).toBeInTheDocument();
  });

  it("renders today's date with a green circle indicator (data-testid='today-indicator')", () => {
    const now = new Date();
    const month = now.getMonth() + 1; // 1-based
    const year = now.getFullYear();
    const todayStr = `${year}-${String(month).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

    const data: CalendarDayData[] = [
      {
        date: todayStr,
        sessions: [
          { projectId: "p1", chartId: "c1", projectName: "Test Project", stitchCount: 100 },
        ],
      },
    ];

    render(
      <StitchingCalendar data={data} initialMonth={month} initialYear={year} {...OPEN_RANGE} />,
    );

    const todayIndicator = screen.getByTestId("today-indicator");
    expect(todayIndicator).toBeInTheDocument();
    expect(todayIndicator.className).toContain("bg-success");
  });

  it("renders session pills with project names as links to /charts/{chartId}", () => {
    const data = createMockData();

    render(<StitchingCalendar data={data} initialMonth={5} initialYear={2026} {...OPEN_RANGE} />);

    // Check for links to charts (using chartId, not projectId)
    const dragonLinks = screen.getAllByRole("link", {
      name: /Dragon Sampler/,
    });
    expect(dragonLinks.length).toBeGreaterThan(0);
    expect(dragonLinks[0]).toHaveAttribute("href", "/charts/c1");

    const winterLinks = screen.getAllByRole("link", {
      name: /Winter Village/,
    });
    expect(winterLinks.length).toBeGreaterThan(0);
    expect(winterLinks[0]).toHaveAttribute("href", "/charts/c2");
  });

  it('month navigation prev/next buttons have aria-label "Previous month" / "Next month"', () => {
    render(<StitchingCalendar data={[]} initialMonth={5} initialYear={2026} {...OPEN_RANGE} />);

    expect(screen.getByRole("button", { name: "Previous month" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next month" })).toBeInTheDocument();
  });

  it("clicking next month button calls fetchCalendarMonth with correct month/year", async () => {
    const { fetchCalendarMonth } = await import("@/lib/actions/stats-actions");
    const mockFetch = vi.mocked(fetchCalendarMonth);
    mockFetch.mockResolvedValue({ success: true, data: [] });

    render(<StitchingCalendar data={[]} initialMonth={5} initialYear={2026} {...OPEN_RANGE} />);

    const nextBtn = screen.getByRole("button", { name: "Next month" });
    fireEvent.click(nextBtn);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(6, 2026);
    });
  });

  it('empty month shows "No sessions this month" text', () => {
    render(<StitchingCalendar data={[]} initialMonth={5} initialYear={2026} {...OPEN_RANGE} />);

    expect(screen.getByText("No sessions this month")).toBeInTheDocument();
  });

  it("calendar legend renders project color swatches below the grid", () => {
    const data = createMockData();

    render(<StitchingCalendar data={data} initialMonth={5} initialYear={2026} {...OPEN_RANGE} />);

    // Legend should show project names
    const legendContainer = screen.getByTestId("calendar-legend");
    expect(legendContainer).toBeInTheDocument();

    // Both project names should appear in the legend
    const dragonLegendTexts = screen.getAllByText("Dragon Sampler");
    const winterLegendTexts = screen.getAllByText("Winter Village");
    // At least one occurrence of each in legend
    expect(dragonLegendTexts.length).toBeGreaterThan(0);
    expect(winterLegendTexts.length).toBeGreaterThan(0);
  });

  it("padding cells for days before month start use bg-muted styling", () => {
    render(<StitchingCalendar data={[]} initialMonth={5} initialYear={2026} {...OPEN_RANGE} />);

    // May 2026 starts on Friday, so Mon-Thu should be padding cells (4 cells)
    const paddingCells = screen.getAllByTestId("padding-cell");
    expect(paddingCells.length).toBeGreaterThan(0);
    expect(paddingCells[0].className).toContain("bg-muted");
  });

  it("navigates backward across year boundary (Jan -> Dec)", async () => {
    const { fetchCalendarMonth } = await import("@/lib/actions/stats-actions");
    const mockFetch = vi.mocked(fetchCalendarMonth);
    mockFetch.mockResolvedValue({ success: true, data: [] });

    render(<StitchingCalendar data={[]} initialMonth={1} initialYear={2026} {...OPEN_RANGE} />);

    const prevBtn = screen.getByRole("button", { name: "Previous month" });
    fireEvent.click(prevBtn);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(12, 2025);
    });
  });

  it("navigates forward across year boundary (Dec -> Jan)", async () => {
    const { fetchCalendarMonth } = await import("@/lib/actions/stats-actions");
    const mockFetch = vi.mocked(fetchCalendarMonth);
    mockFetch.mockResolvedValue({ success: true, data: [] });

    render(<StitchingCalendar data={[]} initialMonth={12} initialYear={2026} {...OPEN_RANGE} />);

    const nextBtn = screen.getByRole("button", { name: "Next month" });
    fireEvent.click(nextBtn);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(1, 2027);
    });
  });

  it("goes back no further than January of the first year", () => {
    const range = { firstYear: 2025, lastMonth: { year: 2026, month: 5 } };
    const { rerender } = render(
      <StitchingCalendar data={[]} initialMonth={1} initialYear={2026} {...range} />,
    );
    expect(screen.getByRole("button", { name: "Previous month" })).toBeEnabled();

    rerender(<StitchingCalendar data={[]} initialMonth={2} initialYear={2025} {...range} />);
    expect(screen.getByRole("button", { name: "Previous month" })).toBeEnabled();

    rerender(<StitchingCalendar data={[]} initialMonth={1} initialYear={2025} {...range} />);
    expect(screen.getByRole("button", { name: "Previous month" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next month" })).toBeEnabled();
  });

  it("goes forward no further than the last month", () => {
    const range = { firstYear: 2025, lastMonth: { year: 2026, month: 5 } };
    const { rerender } = render(
      <StitchingCalendar data={[]} initialMonth={12} initialYear={2025} {...range} />,
    );
    expect(screen.getByRole("button", { name: "Next month" })).toBeEnabled();

    rerender(<StitchingCalendar data={[]} initialMonth={4} initialYear={2026} {...range} />);
    expect(screen.getByRole("button", { name: "Next month" })).toBeEnabled();

    rerender(<StitchingCalendar data={[]} initialMonth={5} initialYear={2026} {...range} />);
    expect(screen.getByRole("button", { name: "Next month" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Previous month" })).toBeEnabled();
  });

  it("stays on the month she went to when the page is sent again with the same sessions", async () => {
    const { fetchCalendarMonth } = await import("@/lib/actions/stats-actions");
    vi.mocked(fetchCalendarMonth).mockResolvedValue({ success: true, data: [] });
    const { rerender } = render(
      <StitchingCalendar
        data={createMockData()}
        initialMonth={5}
        initialYear={2026}
        {...OPEN_RANGE}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
    expect(await screen.findByText("April 2026")).toBeInTheDocument();

    rerender(
      <StitchingCalendar
        data={createMockData()}
        initialMonth={5}
        initialYear={2026}
        {...OPEN_RANGE}
      />,
    );

    expect(screen.getByText("April 2026")).toBeInTheDocument();
  });

  it("shows a session logged since, when the page is sent again with it", () => {
    const { rerender } = render(
      <StitchingCalendar data={[]} initialMonth={5} initialYear={2026} {...OPEN_RANGE} />,
    );
    expect(screen.getByText("No sessions this month")).toBeInTheDocument();

    rerender(
      <StitchingCalendar
        data={createMockData()}
        initialMonth={5}
        initialYear={2026}
        {...OPEN_RANGE}
      />,
    );

    expect(screen.queryByText("No sessions this month")).not.toBeInTheDocument();
  });

  it("adds a session logged to the month on screen when the page is sent again", async () => {
    const { fetchCalendarMonth } = await import("@/lib/actions/stats-actions");
    vi.mocked(fetchCalendarMonth).mockResolvedValue({ success: true, data: [] });
    const calendar = () => (
      <StitchingCalendar
        data={createMockData()}
        initialMonth={5}
        initialYear={2026}
        {...OPEN_RANGE}
      />
    );
    const { rerender } = render(calendar());
    fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
    expect(await screen.findByText("No sessions this month")).toBeInTheDocument();

    vi.mocked(fetchCalendarMonth).mockResolvedValue({
      success: true,
      data: [
        {
          date: "2026-04-12",
          sessions: [
            { projectId: "p3", chartId: "c3", projectName: "Backdated Rose", stitchCount: 80 },
          ],
        },
      ],
    });
    rerender(calendar());

    expect((await screen.findAllByText(/Backdated Rose/)).length).toBeGreaterThan(0);
    expect(screen.getByText("April 2026")).toBeInTheDocument();
    expect(fetchCalendarMonth).toHaveBeenLastCalledWith(4, 2026);
  });

  it("asks for nothing more when the page is sent again on the month it opened with", async () => {
    const { fetchCalendarMonth } = await import("@/lib/actions/stats-actions");
    const calendar = () => (
      <StitchingCalendar
        data={createMockData()}
        initialMonth={5}
        initialYear={2026}
        {...OPEN_RANGE}
      />
    );
    const { rerender } = render(calendar());
    rerender(calendar());

    expect(fetchCalendarMonth).not.toHaveBeenCalled();
  });

  describe("when the page is sent again during a load", () => {
    type MonthResult = { success: true; data: CalendarDayData[] };
    const none: MonthResult = { success: true, data: [] };
    const dayWith = (date: string, projectName: string): CalendarDayData[] => [
      { date, sessions: [{ projectId: "p3", chartId: "c3", projectName, stitchCount: 80 }] },
    ];
    const calendar = (data: CalendarDayData[]) => (
      <StitchingCalendar data={data} initialMonth={5} initialYear={2026} {...OPEN_RANGE} />
    );

    async function holdNextLoad() {
      const { fetchCalendarMonth } = await import("@/lib/actions/stats-actions");
      const mockFetch = vi.mocked(fetchCalendarMonth);
      let finishLoading!: (result: MonthResult) => void;
      mockFetch.mockReturnValueOnce(
        new Promise((resolve) => {
          finishLoading = resolve;
        }),
      );
      return { mockFetch, finishLoading };
    }

    beforeEach(async () => {
      const { fetchCalendarMonth } = await import("@/lib/actions/stats-actions");
      vi.mocked(fetchCalendarMonth).mockReset();
    });

    it("asks for the new month again once it has loaded", async () => {
      const { mockFetch, finishLoading } = await holdNextLoad();
      mockFetch.mockResolvedValue({
        success: true,
        data: dayWith("2026-04-12", "Backdated Rose"),
      });
      const { rerender } = render(calendar([]));
      fireEvent.click(screen.getByRole("button", { name: "Previous month" }));

      rerender(calendar([]));
      expect(mockFetch).toHaveBeenCalledTimes(1);
      finishLoading(none);

      expect((await screen.findAllByText(/Backdated Rose/)).length).toBeGreaterThan(0);
      expect(screen.getByText("April 2026")).toBeInTheDocument();
      expect(mockFetch.mock.calls).toEqual([
        [4, 2026],
        [4, 2026],
      ]);
    });

    it("keeps a new session in the opening month when an older load of it finishes after", async () => {
      const { fetchCalendarMonth } = await import("@/lib/actions/stats-actions");
      vi.mocked(fetchCalendarMonth).mockResolvedValueOnce(none);
      const { mockFetch, finishLoading } = await holdNextLoad();
      const withNewSession = dayWith("2026-05-12", "Fresh Fern");
      mockFetch.mockResolvedValue({ success: true, data: withNewSession });
      const { rerender } = render(calendar([]));
      fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
      await screen.findByText("April 2026");
      await waitFor(() => expect(screen.getByRole("button", { name: "Next month" })).toBeEnabled());
      fireEvent.click(screen.getByRole("button", { name: "Next month" }));

      rerender(calendar(withNewSession));
      finishLoading(none);

      await waitFor(() =>
        expect(mockFetch.mock.calls).toEqual([
          [4, 2026],
          [5, 2026],
          [5, 2026],
        ]),
      );
      expect((await screen.findAllByText(/Fresh Fern/)).length).toBeGreaterThan(0);
      expect(screen.getByText("May 2026")).toBeInTheDocument();
    });

    it("keeps that new session when the page is sent once more just as the load ends", async () => {
      const { fetchCalendarMonth } = await import("@/lib/actions/stats-actions");
      vi.mocked(fetchCalendarMonth).mockResolvedValueOnce(none);
      const { mockFetch, finishLoading } = await holdNextLoad();
      const withNewSession = () => dayWith("2026-05-12", "Fresh Fern");
      mockFetch.mockResolvedValue({ success: true, data: withNewSession() });
      const { rerender } = render(calendar([]));
      fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
      await screen.findByText("April 2026");
      await waitFor(() => expect(screen.getByRole("button", { name: "Next month" })).toBeEnabled());
      fireEvent.click(screen.getByRole("button", { name: "Next month" }));

      rerender(calendar(withNewSession()));
      // React holds a transition started during a load and shows it as the load ends
      startTransition(() => rerender(calendar(withNewSession())));
      finishLoading(none);

      await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(3));
      expect((await screen.findAllByText(/Fresh Fern/)).length).toBeGreaterThan(0);
    });

    it("stays on the opening month when a new session in it arrives just as another month loads", async () => {
      const { mockFetch, finishLoading } = await holdNextLoad();
      mockFetch.mockResolvedValue(none);
      const { rerender } = render(calendar([]));
      fireEvent.click(screen.getByRole("button", { name: "Previous month" }));

      rerender(calendar([]));
      startTransition(() => rerender(calendar(dayWith("2026-05-12", "Fresh Fern"))));
      finishLoading(none);

      expect((await screen.findAllByText(/Fresh Fern/)).length).toBeGreaterThan(0);
      await waitFor(() =>
        expect(screen.getByRole("button", { name: "Previous month" })).toBeEnabled(),
      );
      expect(screen.getByText("May 2026")).toBeInTheDocument();
      expect(mockFetch.mock.calls).toEqual([[4, 2026]]);
    });
  });
});
