import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@/__tests__/test-utils";
import { SeriesCard, getCompletionPercent } from "./series-card";
import { createMockSeriesWithStats } from "@/__tests__/mocks";

describe("SeriesCard", () => {
  it("renders series name and designer name", () => {
    const series = createMockSeriesWithStats({
      name: "Mini Bottles",
      designers: [{ id: "d1", name: "Nora Corbett" }],
    });
    render(<SeriesCard series={series} imageUrls={{}} />);

    expect(screen.getByText("Mini Bottles")).toBeInTheDocument();
    expect(screen.getByText("by Nora Corbett")).toBeInTheDocument();
  });

  it("names every designer, and no designer line when its charts name none", () => {
    const series = createMockSeriesWithStats({
      designers: [
        { id: "d1", name: "Nora Corbett" },
        { id: "d2", name: "Teresa Wentzler" },
      ],
    });
    const { rerender } = render(<SeriesCard series={series} imageUrls={{}} />);
    expect(screen.getByText("by Nora Corbett and Teresa Wentzler")).toBeInTheDocument();

    rerender(<SeriesCard series={{ ...series, designers: [] }} imageUrls={{}} />);
    expect(screen.queryByText(/^by /)).not.toBeInTheDocument();
  });

  it("renders progress bar with correct width percentage", () => {
    const series = createMockSeriesWithStats({
      progress: { ownedCount: 8, finishedCount: 3, totalCount: 15 },
    });
    render(<SeriesCard series={series} imageUrls={{}} />);

    const progressBar = document.querySelector("[style]");
    expect(progressBar).toHaveStyle({ width: "38%" });
  });

  it("renders stats row with 'X of Y finished' when totalCount is set", () => {
    const series = createMockSeriesWithStats({
      totalCount: 15,
      progress: { ownedCount: 8, finishedCount: 3, totalCount: 15 },
    });
    render(<SeriesCard series={series} imageUrls={{}} />);

    expect(screen.getByText("3 of 8 finished")).toBeInTheDocument();
  });

  it("says how many of the series are owned when its total is known", () => {
    const series = createMockSeriesWithStats({
      totalCount: 12,
      progress: { ownedCount: 7, finishedCount: 3, totalCount: 12 },
    });
    render(<SeriesCard series={series} imageUrls={{}} />);

    expect(screen.getByText("3 of 7 finished")).toBeInTheDocument();
    expect(screen.getByText("7 of 12 owned")).toBeInTheDocument();
  });

  it("says nothing about owning when the series has no total", () => {
    const series = createMockSeriesWithStats({
      totalCount: null,
      progress: { ownedCount: 5, finishedCount: 2, totalCount: null },
    });
    render(<SeriesCard series={series} imageUrls={{}} />);

    expect(screen.queryByText(/owned/)).not.toBeInTheDocument();
  });

  it("renders stats row with 'X finished . Y charts' when totalCount is null", () => {
    const series = createMockSeriesWithStats({
      totalCount: null,
      progress: { ownedCount: 5, finishedCount: 2, totalCount: null },
    });
    render(<SeriesCard series={series} imageUrls={{}} />);

    const statEl = screen.getByText((content) => {
      return content.includes("2 finished") && content.includes("5 charts");
    });
    expect(statEl).toBeInTheDocument();
  });

  it("renders as a Link to /series/{id}", () => {
    const series = createMockSeriesWithStats({ id: "s1" });
    render(<SeriesCard series={series} imageUrls={{}} />);

    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/series/s1");
  });

  it("renders delete button when onDelete is provided", () => {
    const series = createMockSeriesWithStats({ name: "My Series" });
    render(<SeriesCard series={series} imageUrls={{}} onDelete={vi.fn()} />);

    expect(screen.getByLabelText("Delete My Series")).toBeInTheDocument();
  });

  it("does NOT render delete button when onDelete is omitted", () => {
    const series = createMockSeriesWithStats({ name: "My Series" });
    render(<SeriesCard series={series} imageUrls={{}} />);

    expect(screen.queryByLabelText("Delete My Series")).not.toBeInTheDocument();
  });

  it("delete button calls onDelete and stops event propagation", () => {
    const onDelete = vi.fn();
    const series = createMockSeriesWithStats({ name: "My Series" });
    render(<SeriesCard series={series} imageUrls={{}} onDelete={onDelete} />);

    const deleteBtn = screen.getByLabelText("Delete My Series");
    fireEvent.click(deleteBtn);

    expect(onDelete).toHaveBeenCalledTimes(1);
  });
});

describe("SeriesCard covers", () => {
  function coverChart(n: number, coverKey: string | null = `covers/c${n}/thumb.webp`) {
    return { id: `c${n}`, coverKey, focalPointX: null, focalPointY: null };
  }

  const imageUrls = {
    "covers/c1/thumb.webp": "https://r2.test/c1",
    "covers/c2/thumb.webp": "https://r2.test/c2",
    "covers/c3/thumb.webp": "https://r2.test/c3",
    "covers/c4/thumb.webp": "https://r2.test/c4",
  };

  function pictures(container: HTMLElement) {
    return [...container.querySelectorAll("img")].map((img) => img.getAttribute("src"));
  }

  it("shows four covers and counts the rest on the last one", () => {
    const series = createMockSeriesWithStats({
      progress: { ownedCount: 7, finishedCount: 3, totalCount: null },
      coverCharts: [1, 2, 3, 4].map((n) => coverChart(n)),
    });
    const { container } = render(<SeriesCard series={series} imageUrls={imageUrls} />);

    expect(pictures(container)).toEqual([
      "https://r2.test/c1",
      "https://r2.test/c2",
      "https://r2.test/c3",
      "https://r2.test/c4",
    ]);
    expect(screen.getByText("+3")).toBeInTheDocument();
  });

  it("counts nothing more when every chart is showing", () => {
    const series = createMockSeriesWithStats({
      progress: { ownedCount: 4, finishedCount: 0, totalCount: 12 },
      coverCharts: [1, 2, 3, 4].map((n) => coverChart(n)),
    });
    render(<SeriesCard series={series} imageUrls={imageUrls} />);

    expect(screen.queryByText(/^\+/)).not.toBeInTheDocument();
  });

  it("keeps a place for a chart with no cover, or whose picture has no address", () => {
    const series = createMockSeriesWithStats({
      progress: { ownedCount: 3, finishedCount: 0, totalCount: null },
      coverCharts: [coverChart(1), coverChart(2, null), coverChart(9)],
    });
    const { container } = render(<SeriesCard series={series} imageUrls={imageUrls} />);

    expect(pictures(container)).toEqual(["https://r2.test/c1"]);
    expect(screen.getAllByTestId("cover-placeholder")).toHaveLength(2);
  });

  it("shows the placeholder for a picture that will not load, and tries again at a new address", () => {
    const series = createMockSeriesWithStats({
      progress: { ownedCount: 1, finishedCount: 0, totalCount: null },
      coverCharts: [coverChart(1)],
    });
    const { container, rerender } = render(<SeriesCard series={series} imageUrls={imageUrls} />);

    fireEvent.error(container.querySelector("img")!);
    expect(screen.getByTestId("cover-placeholder")).toBeInTheDocument();

    rerender(
      <SeriesCard series={series} imageUrls={{ "covers/c1/thumb.webp": "https://r2.test/new" }} />,
    );
    expect(pictures(container)).toEqual(["https://r2.test/new"]);
  });

  it("frames a cover on its focal point", () => {
    const series = createMockSeriesWithStats({
      progress: { ownedCount: 1, finishedCount: 0, totalCount: null },
      coverCharts: [{ ...coverChart(1), focalPointX: 0.25, focalPointY: 0.75 }],
    });
    const { container } = render(<SeriesCard series={series} imageUrls={imageUrls} />);

    expect(container.querySelector("img")).toHaveStyle({ objectPosition: "25% 75%" });
  });

  it("says so when the series has no charts", () => {
    const series = createMockSeriesWithStats();
    render(<SeriesCard series={series} imageUrls={{}} />);

    expect(screen.getByText("No charts in this series yet")).toBeInTheDocument();
  });
});

describe("getCompletionPercent", () => {
  it("returns 0 when ownedCount is 0", () => {
    const series = createMockSeriesWithStats({
      progress: { ownedCount: 0, finishedCount: 0, totalCount: null },
    });
    expect(getCompletionPercent(series)).toBe(0);
  });

  it("returns correct rounded percentage", () => {
    const series = createMockSeriesWithStats({
      progress: { ownedCount: 8, finishedCount: 3, totalCount: 15 },
    });
    expect(getCompletionPercent(series)).toBe(38);
  });
});
