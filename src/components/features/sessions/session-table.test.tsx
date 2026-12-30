import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@/__tests__/test-utils";
import { SessionTable } from "./session-table";
import type { LoggingPart, StitchSessionRow } from "@/types/session";

function createSession(overrides: Partial<StitchSessionRow> = {}): StitchSessionRow {
  return {
    id: "session-1",
    projectId: "proj-1",
    projectName: "Autumn Sampler",
    date: new Date("2026-03-19T12:00:00"),
    stitchCount: 423,
    timeSpentMinutes: 75,
    photoKey: null,
    createdAt: new Date("2026-03-19T10:00:00Z"),
    parts: [],
    ...overrides,
  };
}

const baseSessions: StitchSessionRow[] = [
  createSession({
    id: "s1",
    date: new Date("2026-03-19T12:00:00"),
    stitchCount: 423,
    timeSpentMinutes: 75,
  }),
  createSession({
    id: "s2",
    date: new Date("2026-03-18T12:00:00"),
    stitchCount: 512,
    timeSpentMinutes: 90,
    photoKey: "photos/session-s2.jpg",
  }),
  createSession({
    id: "s3",
    date: new Date("2026-03-16T12:00:00"),
    stitchCount: 380,
    timeSpentMinutes: 65,
  }),
];

describe("SessionTable", () => {
  const defaultProps = {
    sessions: baseSessions,
    onEditSession: vi.fn(),
  };

  it("renders all session rows with date, stitch count, time, and photo columns", () => {
    render(<SessionTable {...defaultProps} />);

    // Each value appears twice: once in table, once in mobile cards
    expect(screen.getAllByText("Mar 19, 2026")).toHaveLength(2);
    expect(screen.getAllByText("Mar 18, 2026")).toHaveLength(2);
    expect(screen.getAllByText("Mar 16, 2026")).toHaveLength(2);

    expect(screen.getAllByText("423")).toHaveLength(1); // table only (mobile shows "423 stitches")
    expect(screen.getAllByText("512")).toHaveLength(1);
    expect(screen.getAllByText("380")).toHaveLength(1);

    expect(screen.getAllByText("1h 15m")).toHaveLength(2);
    expect(screen.getAllByText("1h 30m")).toHaveLength(2);
    expect(screen.getAllByText("1h 5m")).toHaveLength(2);
  });

  it("sorts by date desc by default", () => {
    render(<SessionTable {...defaultProps} />);

    const rows = screen.getAllByRole("row");
    // header + 3 data rows
    expect(rows).toHaveLength(4);

    // First data row should be most recent (Mar 19)
    const cells = rows[1].querySelectorAll("td");
    expect(cells[0].textContent).toContain("Mar 19, 2026");
  });

  it("clicking date header toggles sort direction", () => {
    render(<SessionTable {...defaultProps} />);

    const dateHeader = screen.getByRole("columnheader", { name: /date/i });
    fireEvent.click(dateHeader);

    // After clicking, sort should flip to asc — oldest first
    const rows = screen.getAllByRole("row");
    const cells = rows[1].querySelectorAll("td");
    expect(cells[0].textContent).toContain("Mar 16, 2026");
  });

  it("clicking stitches header sorts by stitch count", () => {
    render(<SessionTable {...defaultProps} />);

    const stitchesHeader = screen.getByRole("columnheader", { name: /stitches/i });
    fireEvent.click(stitchesHeader);

    // Default new sort is desc — highest first
    const rows = screen.getAllByRole("row");
    const cells = rows[1].querySelectorAll("td");
    expect(cells[1].textContent).toContain("512");
  });

  it("desktop table edit buttons have md:opacity-0 (hover reveals)", () => {
    render(<SessionTable {...defaultProps} />);

    const editButtons = screen.getAllByLabelText("Edit session");
    // 3 in desktop table + 3 in mobile cards = 6
    expect(editButtons).toHaveLength(6);
    const desktopButtons = editButtons.filter((btn) => btn.className.includes("md:opacity-0"));
    expect(desktopButtons).toHaveLength(3);
  });

  it("renders mobile card view with session data", () => {
    render(<SessionTable {...defaultProps} />);

    const mobileCards = document.querySelectorAll(".md\\:hidden > div");
    expect(mobileCards).toHaveLength(3);
  });

  it("shows camera icon for rows with photoKey", () => {
    render(<SessionTable {...defaultProps} />);

    // Only session s2 has photoKey — count emerald camera icons inside table body cells
    const dataRows = screen.getAllByRole("row").slice(1); // skip header
    let cameraCount = 0;
    for (const row of dataRows) {
      // Photo column is 4th cell (index 3) when showProjectName=false
      const photoCell = row.querySelectorAll("td")[3];
      if (photoCell?.querySelector(".text-emerald-500")) {
        cameraCount++;
      }
    }
    expect(cameraCount).toBe(1);
  });

  it("renders empty state message when no sessions", () => {
    render(<SessionTable sessions={[]} />);

    expect(screen.getByText(/no sessions logged/i)).toBeInTheDocument();
  });

  it("renders project name column when showProjectName=true", () => {
    render(<SessionTable {...defaultProps} showProjectName={true} />);

    // Should show a "PROJECT" column header
    expect(screen.getByRole("columnheader", { name: /project/i })).toBeInTheDocument();
    // Should show project name in cells (3 table + 3 mobile cards)
    expect(screen.getAllByText("Autumn Sampler")).toHaveLength(6);
  });

  it("does not render project name column by default", () => {
    render(<SessionTable {...defaultProps} />);

    expect(screen.queryByRole("columnheader", { name: /project/i })).not.toBeInTheDocument();
  });

  it("displays time as dash when timeSpentMinutes is null", () => {
    const sessions = [createSession({ id: "s-null", timeSpentMinutes: null })];
    render(<SessionTable sessions={sessions} />);

    // em-dash for null time — appears in both table and mobile card
    expect(screen.getAllByText("\u2014")).toHaveLength(2);
  });
});

describe("SessionTable — sorted by the server", () => {
  it("keeps the order it was given, since it holds one page of a longer list", () => {
    render(
      <SessionTable
        sessions={baseSessions}
        serverSort={{ sort: { field: "stitches", dir: "asc" }, onSortChange: vi.fn() }}
      />,
    );

    const dates = screen
      .getAllByRole("row")
      .slice(1)
      .map((row) => row.querySelector("td")?.textContent);
    expect(dates).toEqual(["Mar 19, 2026", "Mar 18, 2026", "Mar 16, 2026"]);
    expect(screen.getByRole("columnheader", { name: /stitches/i })).toHaveAttribute(
      "aria-sort",
      "ascending",
    );
  });

  it("asks for a new order instead of sorting: a new column starts highest first, the same one flips", () => {
    const onSortChange = vi.fn();
    render(
      <SessionTable
        sessions={baseSessions}
        serverSort={{ sort: { field: "date", dir: "desc" }, onSortChange }}
      />,
    );

    fireEvent.click(screen.getByRole("columnheader", { name: /time/i }));
    expect(onSortChange).toHaveBeenLastCalledWith({ field: "time", dir: "desc" });

    fireEvent.click(screen.getByRole("columnheader", { name: /date/i }));
    expect(onSortChange).toHaveBeenLastCalledWith({ field: "date", dir: "asc" });
  });
});

describe("SessionTable — calendar-date convention", () => {
  it("shows the stored calendar date, not the browser's local shift of it", () => {
    render(
      <SessionTable
        sessions={[createSession({ id: "s1", date: new Date("2026-08-17T00:00:00.000Z") })]}
      />,
    );

    expect(screen.getAllByText("Aug 17, 2026")).toHaveLength(2);
    expect(screen.queryByText("Aug 16, 2026")).not.toBeInTheDocument();
  });

  it("shows a DST-transition date unshifted", () => {
    render(
      <SessionTable
        sessions={[createSession({ id: "s1", date: new Date("2026-11-01T00:00:00.000Z") })]}
      />,
    );

    expect(screen.getAllByText("Nov 1, 2026")).toHaveLength(2);
  });
});

describe("SessionTable — which part each session was for", () => {
  const projectParts: LoggingPart[] = [
    {
      id: "apr",
      name: "April",
      finished: false,
      stitched: 80,
      untracked: 0,
      finishDay: null,
      size: 2700,
      stitchCount: 2700,
    },
    {
      id: "mar",
      name: "March",
      finished: false,
      stitched: 150,
      untracked: 0,
      finishDay: null,
      size: 2700,
      stitchCount: 2700,
    },
  ];
  const shared = createSession({
    stitchCount: 230,
    parts: [
      { partId: "mar", stitches: 150 },
      { partId: "apr", stitches: 80 },
    ],
  });

  /** The session's words under "Part", then the same session's whole phone card. */
  const partCell = () => {
    const headers = screen.getAllByRole("columnheader").map((header) => header.textContent);
    return within(screen.getAllByRole("row")[1]).getAllByRole("cell")[headers.indexOf("Part")];
  };

  it("names each part of a shared session with its stitches, in the table and on a phone", () => {
    const { container } = render(<SessionTable sessions={[shared]} parts={projectParts} />);

    expect(screen.getByRole("columnheader", { name: "Part" })).toBeInTheDocument();
    expect(partCell()).toHaveTextContent("March 150 · April 80");
    expect(container.querySelector("p")).toHaveTextContent("March 150 · April 80");
  });

  it("names the part alone when the whole session was for it", () => {
    const whole = createSession({ stitchCount: 230, parts: [{ partId: "mar", stitches: 230 }] });
    render(<SessionTable sessions={[whole]} parts={projectParts} />);

    expect(partCell().textContent).toBe("March");
  });

  it("says No part for a session given to none, and for what a split leaves over", () => {
    const { rerender } = render(
      <SessionTable sessions={[createSession({ parts: [] })]} parts={projectParts} />,
    );
    expect(partCell().textContent).toBe("No part");

    const partly = createSession({ stitchCount: 230, parts: [{ partId: "mar", stitches: 150 }] });
    rerender(<SessionTable sessions={[partly]} parts={projectParts} />);
    expect(partCell()).toHaveTextContent("March 150 · No part 80");
  });

  it("leaves a project without parts as it was", () => {
    render(<SessionTable sessions={[createSession()]} parts={[]} />);

    expect(screen.queryByRole("columnheader", { name: "Part" })).not.toBeInTheDocument();
    expect(screen.queryByText("No part")).not.toBeInTheDocument();
  });

  it("across projects, uses each project's own parts and stays blank where there are none", () => {
    render(
      <SessionTable
        showProjectName
        sessions={[
          createSession({ id: "plain", projectName: "Sampler", projectParts: [] }),
          { ...shared, id: "months", projectName: "Twelve Months", projectParts },
        ]}
        serverSort={{ sort: { field: "date", dir: "desc" }, onSortChange: vi.fn() }}
      />,
    );

    expect(partCell()).toBeEmptyDOMElement();
    expect(screen.getAllByRole("row")[2]).toHaveTextContent("Twelve MonthsMarch 150 · April 80");
    expect(screen.queryByText("No part")).not.toBeInTheDocument();
  });
});
