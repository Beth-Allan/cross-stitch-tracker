import { render, screen, waitFor } from "@/__tests__/test-utils";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NuqsTestingAdapter, type UrlUpdateEvent } from "nuqs/adapters/testing";
import { SessionHistoryTable } from "./session-history-table";
import type { SessionHistoryData } from "@/types/stats";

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

function createMockData(overrides?: Partial<SessionHistoryData>): SessionHistoryData {
  return {
    sessions: [
      {
        id: "s1",
        date: "2026-05-15",
        projectId: "p1",
        chartId: "c1",
        projectName: "Dragon Sampler",
        stitchCount: 198,
        timeSpentMinutes: 45,
        hasPhoto: true,
      },
      {
        id: "s2",
        date: "2026-05-14",
        projectId: "p2",
        chartId: "c2",
        projectName: "Winter Village",
        stitchCount: 356,
        timeSpentMinutes: null,
        hasPhoto: false,
      },
      {
        id: "s3",
        date: "2026-05-13",
        projectId: "p1",
        chartId: "c1",
        projectName: "Dragon Sampler",
        stitchCount: 120,
        timeSpentMinutes: 90,
        hasPhoto: true,
      },
    ],
    total: 3,
    page: 1,
    pageSize: 25,
    totalPages: 1,
    ...overrides,
  };
}

const mockProjects = [
  { id: "p1", name: "Dragon Sampler" },
  { id: "p2", name: "Winter Village" },
];

const onUrlUpdate = vi.fn<(event: UrlUpdateEvent) => void>();

function renderWithNuqs(ui: React.ReactElement, searchParams = "") {
  return render(ui, {
    wrapper: ({ children }) => (
      <NuqsTestingAdapter searchParams={searchParams} onUrlUpdate={onUrlUpdate} hasMemory>
        {children}
      </NuqsTestingAdapter>
    ),
  });
}

function lastUrlUpdate() {
  const event = onUrlUpdate.mock.lastCall?.[0];
  if (!event) throw new Error("The address was not updated");
  return event;
}

describe("SessionHistoryTable", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders table rows with Date, Project, Stitches, Time, Photo columns", () => {
    renderWithNuqs(<SessionHistoryTable data={createMockData()} projects={mockProjects} />);

    // Check column headers exist (use getAllByText for "Project" which appears in filter label too)
    expect(screen.getByText("Date")).toBeInTheDocument();
    expect(screen.getAllByText("Project").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Stitches")).toBeInTheDocument();
    expect(screen.getByText("Time")).toBeInTheDocument();
  });

  it("date column shows formatted dates (MMM d, yyyy)", () => {
    renderWithNuqs(<SessionHistoryTable data={createMockData()} projects={mockProjects} />);

    expect(screen.getByText("May 15, 2026")).toBeInTheDocument();
    expect(screen.getByText("May 14, 2026")).toBeInTheDocument();
    expect(screen.getByText("May 13, 2026")).toBeInTheDocument();
  });

  it("project names are rendered as clickable Links to /charts/{chartId}", () => {
    renderWithNuqs(<SessionHistoryTable data={createMockData()} projects={mockProjects} />);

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

  it('time column shows formatted time when timeSpentMinutes is not null, "--" when null', () => {
    renderWithNuqs(<SessionHistoryTable data={createMockData()} projects={mockProjects} />);

    // 45 minutes = "45m"
    expect(screen.getByText("45m")).toBeInTheDocument();
    // 90 minutes = "1h 30m"
    expect(screen.getByText("1h 30m")).toBeInTheDocument();
    // null time = "--"
    expect(screen.getByText("--")).toBeInTheDocument();
  });

  it("photo column shows Camera icon when hasPhoto is true", () => {
    renderWithNuqs(<SessionHistoryTable data={createMockData()} projects={mockProjects} />);

    // Two sessions have photos
    const cameraIcons = screen.getAllByTestId("photo-indicator");
    expect(cameraIcons).toHaveLength(2);
  });

  it("sort headers show ArrowUpDown icon for sortable columns (Date, Stitches, Time)", () => {
    renderWithNuqs(<SessionHistoryTable data={createMockData()} projects={mockProjects} />);

    // Date is the default sort, so it should have the arrow indicator
    const dateHeader = screen.getByRole("button", { name: /Date/ });
    expect(dateHeader).toBeInTheDocument();

    const stitchesHeader = screen.getByRole("button", { name: /Stitches/ });
    expect(stitchesHeader).toBeInTheDocument();

    const timeHeader = screen.getByRole("button", { name: /Time/ });
    expect(timeHeader).toBeInTheDocument();
  });

  it('"Page N of M" text rendered with correct values', () => {
    renderWithNuqs(
      <SessionHistoryTable
        data={createMockData({ page: 2, totalPages: 5 })}
        projects={mockProjects}
      />,
      "?page=2",
    );

    expect(screen.getByText("Page 2 of 5")).toBeInTheDocument();
  });

  it("Previous/Next pagination buttons rendered", () => {
    renderWithNuqs(
      <SessionHistoryTable
        data={createMockData({ page: 2, totalPages: 5 })}
        projects={mockProjects}
      />,
      "?page=2",
    );

    expect(screen.getByRole("button", { name: "Previous" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeInTheDocument();
  });

  it('empty state shows "No sessions match your filters"', () => {
    renderWithNuqs(
      <SessionHistoryTable
        data={{
          sessions: [],
          total: 0,
          page: 1,
          pageSize: 25,
          totalPages: 0,
        }}
        projects={mockProjects}
      />,
    );

    expect(screen.getByText("No sessions match your filters")).toBeInTheDocument();
  });

  it('project filter dropdown renders with "All Projects" default', () => {
    renderWithNuqs(<SessionHistoryTable data={createMockData()} projects={mockProjects} />);

    // "Project" label should appear (in filter area and table header)
    const projectTexts = screen.getAllByText("Project");
    expect(projectTexts.length).toBeGreaterThanOrEqual(2);

    // The select trigger should be rendered (data-slot="select-trigger")
    const trigger = document.querySelector('[data-slot="select-trigger"]');
    expect(trigger).toBeInTheDocument();
  });

  it("shows 'All Projects' in the filter when no project is picked", () => {
    renderWithNuqs(<SessionHistoryTable data={createMockData()} projects={mockProjects} />);

    const trigger = document.querySelector('[data-slot="select-trigger"]');
    expect(trigger).toHaveTextContent("All Projects");
  });

  it("shows the picked project's name in the filter, not its id", () => {
    render(<SessionHistoryTable data={createMockData()} projects={mockProjects} />, {
      wrapper: ({ children }) => (
        <NuqsTestingAdapter searchParams="?project=p2">{children}</NuqsTestingAdapter>
      ),
    });

    const trigger = document.querySelector('[data-slot="select-trigger"]');
    expect(trigger).toHaveTextContent("Winter Village");
    expect(trigger).not.toHaveTextContent("p2");
  });

  it("says the project list could not load instead of offering an empty filter", () => {
    renderWithNuqs(<SessionHistoryTable data={createMockData()} projects={null} />);

    expect(screen.getByRole("status")).toHaveTextContent("Couldn't load your projects");
  });

  it("does not report a failure when the project list loaded", () => {
    renderWithNuqs(<SessionHistoryTable data={createMockData()} projects={mockProjects} />);

    expect(screen.queryByText(/couldn't load your projects/i)).not.toBeInTheDocument();
  });

  describe("asking the server for new rows", () => {
    function renderPage(page: number, searchParams: string) {
      renderWithNuqs(
        <SessionHistoryTable
          data={createMockData({ total: 110, page, totalPages: 5 })}
          projects={mockProjects}
        />,
        searchParams,
      );
    }

    // nuqs only refetches the page's data when an update is not shallow
    it("Next asks for the next page", async () => {
      const user = userEvent.setup();
      renderPage(2, "?tab=activity&page=2");

      await user.click(screen.getByRole("button", { name: "Next" }));

      expect(lastUrlUpdate().searchParams.get("page")).toBe("3");
      expect(lastUrlUpdate().searchParams.get("tab")).toBe("activity");
      expect(lastUrlUpdate().options.shallow).toBe(false);
    });

    it("Previous asks for the page before", async () => {
      const user = userEvent.setup();
      renderPage(3, "?page=3");

      await user.click(screen.getByRole("button", { name: "Previous" }));

      expect(lastUrlUpdate().searchParams.get("page")).toBe("2");
      expect(lastUrlUpdate().options.shallow).toBe(false);
    });

    it("a second click on Next before the rows arrive moves on another page", async () => {
      const user = userEvent.setup();
      renderPage(1, "");

      await user.click(screen.getByRole("button", { name: "Next" }));
      await user.click(screen.getByRole("button", { name: "Next" }));

      expect(lastUrlUpdate().searchParams.get("page")).toBe("3");
    });

    it("Previous counts from the last page when the address is past the end", async () => {
      const user = userEvent.setup();
      renderPage(99, "?page=99");

      await user.click(screen.getByRole("button", { name: "Previous" }));

      expect(lastUrlUpdate().searchParams.get("page")).toBe("4");
    });

    it("goes to the last page when the one delivered is past the end", async () => {
      renderWithNuqs(
        <SessionHistoryTable
          data={createMockData({ sessions: [], total: 25, page: 2, totalPages: 1 })}
          projects={mockProjects}
        />,
        "?tab=activity&page=2",
      );

      await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
      expect(lastUrlUpdate().searchParams.get("page")).toBeNull();
      expect(lastUrlUpdate().searchParams.get("tab")).toBe("activity");
      expect(lastUrlUpdate().options.shallow).toBe(false);
    });

    it("leaves the address alone when nothing matches the filter", async () => {
      renderWithNuqs(
        <SessionHistoryTable
          data={createMockData({ sessions: [], total: 0, page: 1, totalPages: 0 })}
          projects={mockProjects}
        />,
        "?project=p2",
      );

      // nuqs writes the address on a later tick, so checking at once would always pass
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(onUrlUpdate).not.toHaveBeenCalled();
    });

    it("a column heading asks for that order, from the first page", async () => {
      const user = userEvent.setup();
      renderPage(2, "?page=2");

      await user.click(screen.getByRole("button", { name: "Stitches" }));

      expect(lastUrlUpdate().searchParams.get("sort")).toBe("stitches");
      expect(lastUrlUpdate().searchParams.get("page")).toBeNull();
      expect(lastUrlUpdate().options.shallow).toBe(false);
    });

    it("the project filter asks for that project's sessions, from the first page", async () => {
      const user = userEvent.setup();
      renderPage(2, "?page=2");

      await user.click(screen.getByRole("combobox"));
      await user.click(await screen.findByRole("option", { name: "Winter Village" }));

      expect(lastUrlUpdate().searchParams.get("project")).toBe("p2");
      expect(lastUrlUpdate().searchParams.get("page")).toBeNull();
      expect(lastUrlUpdate().options.shallow).toBe(false);
    });
  });
});
