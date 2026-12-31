import { CAUGHT_UP, FOURTH_PART_IN } from "@/__tests__/mocks/factories";
import { render, screen } from "@/__tests__/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CurrentlyStitchingCard } from "./currently-stitching-card";
import type { CurrentlyStitchingProject } from "@/types/dashboard";

// Mock next/link
vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    className,
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

// Mock CoverPlaceholder
vi.mock("@/components/features/gallery/cover-placeholder", () => ({
  CoverPlaceholder: ({ status }: { status: string }) => (
    <div data-testid="cover-placeholder">{status}</div>
  ),
}));

// Mock StatusBadge
vi.mock("@/components/features/charts/status-badge", () => ({
  StatusBadge: ({ status }: { status: string }) => <span data-testid="status-badge">{status}</span>,
}));

function createMockProject(
  overrides?: Partial<CurrentlyStitchingProject>,
): CurrentlyStitchingProject {
  return {
    projectId: "proj-1",
    chartId: "chart-1",
    projectName: "Enchanted Forest Sampler",
    designerName: "Heaven and Earth Designs",
    coverThumbnailUrl: null,
    focalPointX: null,
    focalPointY: null,
    status: "IN_PROGRESS",
    stitchesCompleted: 15000,
    totalStitches: 45200,
    progressPercent: 33,
    lastSessionDate: new Date("2026-04-15"),
    totalTimeMinutes: 120,
    stitchingDays: 5,
    partsLine: null,
    partsOut: null,
    ...overrides,
  } as CurrentlyStitchingProject;
}

const barValues = () =>
  screen.queryAllByRole("progressbar").map((bar) => bar.getAttribute("aria-valuenow"));

describe("CurrentlyStitchingCard", () => {
  describe("a SAL waiting for its next part", () => {
    it("says Caught up over a full bar, and a second bar for the whole design", () => {
      render(
        <CurrentlyStitchingCard
          project={createMockProject({ progressPercent: 25, partsOut: CAUGHT_UP })}
          imageUrl={null}
          today="2026-04-15"
        />,
      );
      expect(screen.getByText("Caught up")).toBeInTheDocument();
      expect(barValues()).toEqual(["100", "25"]);
      expect(screen.getByText("25% of the whole design")).toBeInTheDocument();
      // The two bars take the one bar's place, and its bare 25% goes with it
      expect(screen.queryByText("25%")).not.toBeInTheDocument();
    });

    it("measures the first bar against the parts that are out once a new one is in", () => {
      render(
        <CurrentlyStitchingCard
          project={createMockProject({ progressPercent: 25, partsOut: FOURTH_PART_IN })}
          imageUrl={null}
          today="2026-04-15"
        />,
      );
      expect(screen.queryByText("Caught up")).not.toBeInTheDocument();
      expect(screen.getByText("75% of the parts out")).toBeInTheDocument();
      expect(barValues()).toEqual(["75", "25"]);
    });
  });

  it("says how many parts are finished, under the stitches", () => {
    const project = createMockProject({ partsLine: "2 of 12 parts finished" });
    render(<CurrentlyStitchingCard project={project} imageUrl={null} today="2026-04-15" />);

    const line = screen.getByText("2 of 12 parts finished");
    expect(line.previousElementSibling).toHaveTextContent(/stitches$/);
  });

  it("has no parts line for a project without parts", () => {
    render(
      <CurrentlyStitchingCard project={createMockProject()} imageUrl={null} today="2026-04-15" />,
    );
    expect(screen.queryByText(/parts?\b/)).not.toBeInTheDocument();
  });

  it("renders project name, designer name, and progress percent", () => {
    const project = createMockProject();
    render(<CurrentlyStitchingCard project={project} imageUrl={null} today="2026-04-15" />);

    expect(screen.getByText("Enchanted Forest Sampler")).toBeInTheDocument();
    expect(screen.getByText("Heaven and Earth Designs")).toBeInTheDocument();
    expect(screen.getByText("33%")).toBeInTheDocument();
  });

  it("renders progress bar with correct width style", () => {
    const project = createMockProject({ progressPercent: 45 });
    const { container } = render(
      <CurrentlyStitchingCard project={project} imageUrl={null} today="2026-04-15" />,
    );

    const fills = container.querySelectorAll("[style]");
    const progressFill = Array.from(fills).find((el) =>
      (el as HTMLElement).style.width?.includes("45%"),
    );
    expect(progressFill).toBeTruthy();
  });

  it("renders link to /charts/{chartId}", () => {
    const project = createMockProject({ chartId: "chart-abc" });
    render(<CurrentlyStitchingCard project={project} imageUrl={null} today="2026-04-15" />);

    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/charts/chart-abc");
  });

  it("renders '0%' when progressPercent is 0", () => {
    const project = createMockProject({ progressPercent: 0 });
    render(<CurrentlyStitchingCard project={project} imageUrl={null} today="2026-04-15" />);

    expect(screen.getByText("0%")).toBeInTheDocument();
  });

  describe("last session", () => {
    // Dates below are counted on a calendar by hand back from Thursday 2026-12-10
    afterEach(() => {
      vi.useRealTimers();
    });

    it("reads a session dated today as 'Today' on an Edmonton evening", () => {
      // 2026-12-11T02:00Z is 19:00 on 2026-12-10 in Edmonton (MST, UTC−7)
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date("2026-12-11T02:00:00.000Z"));
      const project = createMockProject({ lastSessionDate: new Date("2026-12-10T00:00:00.000Z") });

      render(<CurrentlyStitchingCard project={project} imageUrl={null} today="2026-12-10" />);

      expect(screen.getByText("Today")).toBeInTheDocument();
    });

    it("reads a session logged ahead of Edmonton, on tomorrow's date, as 'Today'", () => {
      const project = createMockProject({ lastSessionDate: new Date("2026-12-11T00:00:00.000Z") });

      render(<CurrentlyStitchingCard project={project} imageUrl={null} today="2026-12-10" />);

      expect(screen.getByText("Today")).toBeInTheDocument();
    });

    it("reads a session dated yesterday as 'Yesterday' on an Edmonton evening", () => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date("2026-12-11T02:00:00.000Z"));
      const project = createMockProject({ lastSessionDate: new Date("2026-12-09T00:00:00.000Z") });

      render(<CurrentlyStitchingCard project={project} imageUrl={null} today="2026-12-10" />);

      expect(screen.getByText("Yesterday")).toBeInTheDocument();
    });

    it.each([
      ["2026-12-07", "3 days ago"],
      ["2026-11-26", "2w ago"],
      ["2026-10-01", "2mo ago"],
    ])("reads a session dated %s as '%s' when today is 2026-12-10", (date, expected) => {
      const project = createMockProject({ lastSessionDate: new Date(`${date}T00:00:00.000Z`) });

      render(<CurrentlyStitchingCard project={project} imageUrl={null} today="2026-12-10" />);

      expect(screen.getByText(expected)).toBeInTheDocument();
    });
  });

  describe("Focal point", () => {
    it("applies objectPosition style to cover image when focal point is set", () => {
      const project = createMockProject({ focalPointX: 0.1, focalPointY: 0.9 });
      render(
        <CurrentlyStitchingCard
          project={project}
          imageUrl="https://example.com/thumb.jpg"
          today="2026-04-15"
        />,
      );

      const img = screen.getByRole("img", { name: "Enchanted Forest Sampler" });
      expect(img).toHaveStyle({ objectPosition: "10% 90%" });
    });

    it("does not apply objectPosition when focal point is null", () => {
      const project = createMockProject({ focalPointX: null, focalPointY: null });
      render(
        <CurrentlyStitchingCard
          project={project}
          imageUrl="https://example.com/thumb.jpg"
          today="2026-04-15"
        />,
      );

      const img = screen.getByRole("img", { name: "Enchanted Forest Sampler" });
      expect(img.style.objectPosition).toBeFalsy();
    });
  });
});
