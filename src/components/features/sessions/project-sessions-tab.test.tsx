import { describe, it, expect, vi, beforeEach } from "vitest";
import { toast } from "sonner";
import { fireEvent, render, screen, userEvent, within } from "@/__tests__/test-utils";
import { giveSessionsToPart, updateSession } from "@/lib/actions/session-actions";
import { ProjectSessionsTab } from "./project-sessions-tab";
import type {
  StitchSessionRow,
  ProjectSessionStats,
  ActiveProjectForPicker,
} from "@/types/session";

vi.mock("@/lib/actions/session-actions", () => ({
  createSession: vi.fn(),
  updateSession: vi.fn(),
  deleteSession: vi.fn(),
  giveSessionsToPart: vi.fn(),
}));

vi.mock("@/lib/actions/storage/upload-actions", () => ({
  getPresignedUploadUrl: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), {
    success: vi.fn(),
    error: vi.fn(),
  }),
}));

const mockStats: ProjectSessionStats = {
  totalStitches: 6801,
  sessionsLogged: 13,
  avgPerSession: 523,
  activeSince: new Date("2025-11-20"),
};

const mockSessions: StitchSessionRow[] = [
  {
    id: "s1",
    projectId: "proj-1",
    projectName: "Enchanted Forest",
    date: new Date("2026-03-19T12:00:00"),
    stitchCount: 423,
    timeSpentMinutes: 75,
    photoKey: null,
    createdAt: new Date("2026-03-19T10:00:00Z"),
    parts: [],
  },
  {
    id: "s2",
    projectId: "proj-1",
    projectName: "Enchanted Forest",
    date: new Date("2026-03-18T12:00:00"),
    stitchCount: 512,
    timeSpentMinutes: 90,
    photoKey: "photos/s2.jpg",
    createdAt: new Date("2026-03-18T10:00:00Z"),
    parts: [],
  },
];

const mockActiveProjects: ActiveProjectForPicker[] = [
  {
    projectId: "proj-1",
    chartId: "chart-1",
    chartName: "Enchanted Forest",
    coverThumbnailUrl: null,
    status: "IN_PROGRESS",
    stitchesCompleted: 6801,
    totalStitches: 45200,
    parts: [],
  },
];

describe("ProjectSessionsTab", () => {
  const defaultProps = {
    sessions: mockSessions,
    stats: mockStats,
    imageUrls: {},
    activeProjects: mockActiveProjects,
    projectId: "proj-1",
  };

  it("renders 4 mini-stat cards with correct labels", () => {
    render(<ProjectSessionsTab {...defaultProps} />);

    expect(screen.getByText("TOTAL STITCHES")).toBeInTheDocument();
    expect(screen.getByText("SESSIONS LOGGED")).toBeInTheDocument();
    expect(screen.getByText("AVG PER SESSION")).toBeInTheDocument();
    expect(screen.getByText("ACTIVE SINCE")).toBeInTheDocument();
  });

  it("renders mini-stat card values correctly", () => {
    render(<ProjectSessionsTab {...defaultProps} />);

    expect(screen.getByText("6,801")).toBeInTheDocument();
    expect(screen.getByText("13")).toBeInTheDocument();
    expect(screen.getByText("523")).toBeInTheDocument();
    expect(screen.getByText("Nov 2025")).toBeInTheDocument();
  });

  it("renders SessionTable with sessions data", () => {
    render(<ProjectSessionsTab {...defaultProps} />);

    // Session dates appear in both desktop table and mobile cards
    expect(screen.getAllByText("Mar 19, 2026").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Mar 18, 2026").length).toBeGreaterThanOrEqual(1);
  });

  it("renders Log Session button", () => {
    render(<ProjectSessionsTab {...defaultProps} />);

    expect(screen.getByRole("button", { name: /log session/i })).toBeInTheDocument();
  });

  it("renders session count text", () => {
    render(<ProjectSessionsTab {...defaultProps} />);

    expect(screen.getByText("2 sessions logged")).toBeInTheDocument();
  });

  it("keeps a session's split when only its date is edited", async () => {
    const user = userEvent.setup();
    const parts = [
      { partId: "mar", stitches: 150 },
      { partId: "apr", stitches: 80 },
    ];
    render(
      <ProjectSessionsTab
        {...defaultProps}
        sessions={[{ ...mockSessions[0], stitchCount: 230, parts }]}
        activeProjects={[]}
        projectTotals={{
          chartName: "Enchanted Forest",
          stitchesCompleted: 230,
          totalStitches: 45200,
          parts: [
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
          ],
        }}
      />,
    );

    await user.click(screen.getAllByRole("button", { name: /edit session/i })[0]);
    fireEvent.change(await screen.findByLabelText("Date"), { target: { value: "2026-03-17" } });
    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(updateSession).toHaveBeenCalledWith(
      "s1",
      expect.objectContaining({ date: "2026-03-17", stitchCount: 230, parts }),
    );
  });

  it("renders empty state when no sessions", () => {
    const emptyStats: ProjectSessionStats = {
      totalStitches: 0,
      sessionsLogged: 0,
      avgPerSession: 0,
      activeSince: null,
    };

    render(<ProjectSessionsTab {...defaultProps} sessions={[]} stats={emptyStats} />);

    expect(screen.getByText("No sessions logged for this project yet.")).toBeInTheDocument();

    // Should not render table or stat cards
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.queryByText("TOTAL STITCHES")).not.toBeInTheDocument();

    // Should still have Log Session button
    expect(screen.getByRole("button", { name: /log session/i })).toBeInTheDocument();
  });

  it("renders active since as em-dash when null", () => {
    const statsNoDate: ProjectSessionStats = {
      totalStitches: 100,
      sessionsLogged: 1,
      avgPerSession: 100,
      activeSince: null,
    };

    render(<ProjectSessionsTab {...defaultProps} stats={statsNoDate} />);

    expect(screen.getByText("ACTIVE SINCE")).toBeInTheDocument();
    expect(screen.getByText("\u2014")).toBeInTheDocument();
  });
});

describe("ProjectSessionsTab — calendar-date convention", () => {
  it("shows the month the project became active from the stored date", () => {
    render(
      <ProjectSessionsTab
        sessions={mockSessions}
        stats={{ ...mockStats, activeSince: new Date("2025-11-01T00:00:00.000Z") }}
        imageUrls={{}}
        activeProjects={mockActiveProjects}
        projectId="proj-1"
      />,
    );

    expect(screen.getByText("Nov 2025")).toBeInTheDocument();
  });
});

describe("ProjectSessionsTab — honest failure states", () => {
  const baseProps = {
    imageUrls: {},
    activeProjects: mockActiveProjects,
    projectId: "proj-1",
  };

  it("says the sessions could not load — never that none are logged — when the query fails", () => {
    render(<ProjectSessionsTab {...baseProps} sessions={null} stats={null} />);

    expect(screen.getByText(/temporarily unavailable/i)).toBeInTheDocument();
    expect(screen.queryByText(/no sessions logged for this project yet/i)).not.toBeInTheDocument();
  });

  it("still says none are logged yet when the project genuinely has none", () => {
    render(
      <ProjectSessionsTab
        {...baseProps}
        sessions={[]}
        stats={{ totalStitches: 0, sessionsLogged: 0, avgPerSession: 0, activeSince: null }}
      />,
    );

    expect(screen.getByText(/no sessions logged for this project yet/i)).toBeInTheDocument();
    expect(screen.queryByText(/temporarily unavailable/i)).not.toBeInTheDocument();
  });

  it("never renders zeroed stat cards when the stats query fails", () => {
    render(<ProjectSessionsTab {...baseProps} sessions={mockSessions} stats={null} />);

    expect(screen.queryByText("TOTAL STITCHES")).not.toBeInTheDocument();
    expect(screen.getByText(/temporarily unavailable/i)).toBeInTheDocument();
  });

  it("still lists the sessions it did load when only the stats query fails", () => {
    render(<ProjectSessionsTab {...baseProps} sessions={mockSessions} stats={null} />);

    expect(screen.getByText("2 sessions logged")).toBeInTheDocument();
  });
});

describe("ProjectSessionsTab — completion estimate", () => {
  const NOT_ENOUGH = "Not enough stitching logged yet to estimate";
  const FAILED = "Couldn't work out an estimate right now";
  const props = {
    sessions: mockSessions,
    stats: mockStats,
    imageUrls: {},
    activeProjects: mockActiveProjects,
    projectId: "proj-1",
  };

  it("says so when too little is logged to estimate", () => {
    render(<ProjectSessionsTab {...props} completionEstimate="not-enough-logged" />);

    expect(screen.getByText(NOT_ENOUGH)).toBeInTheDocument();
    expect(screen.queryByText(FAILED)).not.toBeInTheDocument();
  });

  it("says so when the estimate could not be worked out", () => {
    render(<ProjectSessionsTab {...props} completionEstimate="failed" />);

    expect(screen.getByText(FAILED)).toBeInTheDocument();
    expect(screen.queryByText(NOT_ENOUGH)).not.toBeInTheDocument();
  });

  it("shows the estimate and neither line when there is one", () => {
    render(
      <ProjectSessionsTab
        {...props}
        completionEstimate={{
          projectId: "proj-1",
          chartId: "chart-1",
          projectName: "Enchanted Forest",
          stitchesCompleted: 6801,
          totalStitches: 45200,
          percentComplete: 15,
          estimatedDate: "Mar 2027",
          avgPerDay: 90,
        }}
      />,
    );

    expect(screen.getByText("~Mar 2027")).toBeInTheDocument();
    expect(screen.queryByText(NOT_ENOUGH)).not.toBeInTheDocument();
    expect(screen.queryByText(FAILED)).not.toBeInTheDocument();
  });

  it("shows neither line when there is nothing to estimate", () => {
    render(<ProjectSessionsTab {...props} completionEstimate={null} />);

    expect(screen.queryByText(NOT_ENOUGH)).not.toBeInTheDocument();
    expect(screen.queryByText(FAILED)).not.toBeInTheDocument();
  });
});

describe("ProjectSessionsTab — giving sessions to a part", () => {
  const mockGive = vi.mocked(giveSessionsToPart);
  const sessions: StitchSessionRow[] = [
    {
      ...mockSessions[0],
      id: "shared",
      date: new Date("2026-03-19"),
      stitchCount: 230,
      parts: [
        { partId: "mar", stitches: 150 },
        { partId: "apr", stitches: 80 },
      ],
    },
    { ...mockSessions[0], id: "plain-1", date: new Date("2026-03-18"), stitchCount: 400 },
    { ...mockSessions[0], id: "plain-2", date: new Date("2026-03-17"), stitchCount: 500 },
  ];
  const props = {
    sessions,
    stats: mockStats,
    imageUrls: {},
    activeProjects: [],
    projectId: "proj-1",
    projectTotals: {
      chartName: "Twelve Months",
      stitchesCompleted: 1130,
      totalStitches: 32_400,
      parts: [
        {
          id: "mar",
          name: "March",
          finished: false,
          stitched: 2000,
          untracked: 0,
          finishDay: null,
          size: 2700,
          stitchCount: 2700,
        },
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
          id: "may",
          name: "May",
          finished: false,
          stitched: 0,
          untracked: 0,
          finishDay: null,
          size: 0,
          stitchCount: null,
        },
      ],
    },
  };

  /** Every row is drawn twice, in the table and as a phone card; the table's comes first. */
  const box = (date: string) =>
    screen.getAllByRole("checkbox", { name: new RegExp(`^Select the session of ${date}`) })[0];

  /** Answers the bar's question, a moment later than a double tap would. */
  async function pressAgain(user: ReturnType<typeof userEvent.setup>, name: string) {
    const later = Date.now() + 1000;
    const clock = vi.spyOn(Date, "now").mockReturnValue(later);
    await user.click(screen.getByRole("button", { name }));
    clock.mockRestore();
  }

  beforeEach(() => {
    vi.clearAllMocks();
    mockGive.mockResolvedValue({ success: true });
  });

  it("says which part each session was for", () => {
    render(<ProjectSessionsTab {...props} />);

    const [, shared, plain] = screen.getAllByRole("row");
    expect(shared).toHaveTextContent("March 150 · April 80");
    expect(plain).toHaveTextContent("No part");
  });

  it("counts the sessions for no part", () => {
    render(<ProjectSessionsTab {...props} />);

    expect(screen.getByText("3 sessions logged · 2 for no part")).toBeInTheDocument();
  });

  it("offers neither the count nor Select on a project with no parts", () => {
    render(<ProjectSessionsTab {...props} projectTotals={{ ...props.projectTotals, parts: [] }} />);

    expect(screen.getByText("3 sessions logged")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Select" })).not.toBeInTheDocument();
  });

  it("says progress can change once a part is finished", async () => {
    const [march, ...others] = props.projectTotals.parts;
    render(
      <ProjectSessionsTab
        {...props}
        projectTotals={{
          ...props.projectTotals,
          parts: [...others, { ...march, finished: true, finishDay: "2026-03-31", untracked: 700 }],
        }}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Select" }));

    expect(
      screen.getByText(/The project's progress can change, since a finished part already counts/),
    ).toBeInTheDocument();
  });

  it("swaps the edit buttons for tick boxes, and back on Cancel", async () => {
    const user = userEvent.setup();
    render(<ProjectSessionsTab {...props} />);

    await user.click(screen.getByRole("button", { name: "Select" }));

    expect(screen.getByText("0 selected")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit session" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /log session/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Give sessions" })).toBeDisabled();
    expect(
      screen.getByText("Each session keeps its date, time and stitches. Only the part changes."),
    ).toBeInTheDocument();

    await user.click(box("Mar 18, 2026"));
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Edit session" })).not.toHaveLength(0);

    await user.click(screen.getByRole("button", { name: "Select" }));
    expect(screen.getByText("0 selected")).toBeInTheDocument();
  });

  it("hands the keyboard to the bar on Select, and back to Select once it closes", async () => {
    const user = userEvent.setup();
    render(<ProjectSessionsTab {...props} />);
    const bar = () => screen.getByRole("group", { name: "Give sessions to a part" });

    screen.getByRole("button", { name: "Select" }).focus();
    await user.keyboard("{Enter}");
    expect(bar()).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("combobox", { name: "Give to" })).toHaveFocus();

    screen.getByRole("button", { name: "Cancel" }).focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("button", { name: "Select" })).toHaveFocus();

    await user.keyboard("{Enter}");
    await user.click(box("Mar 18, 2026"));
    screen.getByRole("button", { name: "Give 1 session" }).focus();
    await user.keyboard("{Enter}");
    expect(await screen.findByRole("button", { name: "Select" })).toHaveFocus();
  });

  it("leaves the page where it is when she has scrolled away while they are given", async () => {
    const user = userEvent.setup();
    render(<ProjectSessionsTab {...props} />);
    await user.click(screen.getByRole("button", { name: "Select" }));
    await user.click(box("Mar 18, 2026"));
    const rect = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockReturnValue(new DOMRect(0, -900, 300, 60));
    const focus = vi.spyOn(HTMLElement.prototype, "focus");

    await user.click(screen.getByRole("button", { name: "Give 1 session" }));

    expect(await screen.findByRole("button", { name: "Select" })).toHaveFocus();
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: true });
    rect.mockRestore();
    focus.mockRestore();
  });

  it("names the tick boxes of two sessions on one date apart", async () => {
    const [shared, plain] = props.sessions;
    const date = new Date("2026-03-19T00:00:00Z");
    render(
      <ProjectSessionsTab
        {...props}
        sessions={[
          { ...shared, date, stitchCount: 1230, timeSpentMinutes: 90 },
          { ...plain, date, stitchCount: 1230, timeSpentMinutes: null },
        ]}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Select" }));

    const names = within(screen.getByRole("table"))
      .getAllByRole("checkbox")
      .map((tickBox) => tickBox.getAttribute("aria-label"));
    expect(names).toEqual([
      "Select the session of Mar 19, 2026, 1,230 stitches, 1h 30m, March and April",
      "Select the session of Mar 19, 2026, 1,230 stitches",
    ]);
  });

  it("gives the ticked ones to the part picked, one already shared included", async () => {
    const user = userEvent.setup();
    render(<ProjectSessionsTab {...props} />);

    await user.click(screen.getByRole("button", { name: "Select" }));
    await user.click(box("Mar 19, 2026"));
    await user.click(box("Mar 18, 2026"));
    await user.click(box("Mar 17, 2026"));
    await user.click(box("Mar 17, 2026"));
    expect(screen.getByText("2 selected")).toBeInTheDocument();
    await user.selectOptions(screen.getByRole("combobox", { name: "Give to" }), "May");
    await user.click(screen.getByRole("button", { name: "Give 2 sessions" }));
    await pressAgain(user, "Give 2 sessions");

    expect(mockGive).toHaveBeenCalledExactlyOnceWith("proj-1", {
      partId: "may",
      sessionIds: ["shared", "plain-1"],
    });
    expect(toast.success).toHaveBeenCalledWith("2 sessions given to May");
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("asks in the bar before taking the part past its size, and gives them on a second press", async () => {
    const user = userEvent.setup();
    render(<ProjectSessionsTab {...props} />);

    await user.click(screen.getByRole("button", { name: "Select" }));
    // March has 2,000 of 2,700, 150 of it from the shared session, which moves over whole
    await user.click(box("Mar 19, 2026"));
    await user.click(box("Mar 18, 2026"));
    await user.click(box("Mar 17, 2026"));
    await user.click(screen.getByRole("button", { name: "Give 3 sessions" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "This takes March past 100% — 2,980 of 2,700 stitches. It also takes 80 stitches from April. Give them anyway?",
    );
    expect(mockGive).not.toHaveBeenCalled();

    await pressAgain(user, "Give 3 sessions");

    expect(mockGive).toHaveBeenCalledTimes(1);
  });

  describe("when another part would lose stitches", () => {
    const givenWhole = (id: string, partId: string, day: string): StitchSessionRow => ({
      ...mockSessions[0],
      id,
      date: new Date(day),
      stitchCount: 100,
      parts: [{ partId, stitches: 100 }],
    });

    async function pick(dates: string[], to: string, listed = sessions) {
      const user = userEvent.setup();
      render(<ProjectSessionsTab {...props} sessions={listed} />);
      await user.click(screen.getByRole("button", { name: "Select" }));
      for (const date of dates) await user.click(box(date));
      await user.selectOptions(screen.getByRole("combobox", { name: "Give to" }), to);
      return user;
    }

    it("asks first, naming the part and leaving out what the picked part already has", async () => {
      const user = await pick(["Mar 19, 2026"], "April");
      await user.click(screen.getByRole("button", { name: "Give 1 session" }));

      expect(screen.getByRole("alert").textContent).toBe(
        "This takes 150 stitches from March. Give it anyway?",
      );
      expect(mockGive).not.toHaveBeenCalled();

      await pressAgain(user, "Give 1 session");
      expect(mockGive).toHaveBeenCalledExactlyOnceWith("proj-1", {
        partId: "apr",
        sessionIds: ["shared"],
      });
    });

    it("adds up what each part loses, sessions given to it whole included", async () => {
      const user = await pick(["Mar 19, 2026", "Mar 16, 2026"], "May", [
        ...sessions,
        givenWhole("whole", "mar", "2026-03-16"),
      ]);
      await user.click(screen.getByRole("button", { name: "Give 2 sessions" }));

      expect(screen.getByRole("alert").textContent).toBe(
        "This takes 250 stitches from March and 80 from April. Give them anyway?",
      );
    });

    it("gives at once what the picked part already has", async () => {
      const user = await pick(["Mar 16, 2026"], "April", [
        ...sessions,
        givenWhole("whole", "apr", "2026-03-16"),
      ]);
      await user.click(screen.getByRole("button", { name: "Give 1 session" }));

      expect(mockGive).toHaveBeenCalledTimes(1);
    });

    it("asks afresh for another session or part, though the words are the same", async () => {
      const user = await pick(["Mar 16, 2026"], "April", [
        ...sessions,
        givenWhole("whole-1", "mar", "2026-03-16"),
        givenWhole("whole-2", "mar", "2026-03-15"),
      ]);
      const words = "This takes 100 stitches from March. Give it anyway?";
      await user.click(screen.getByRole("button", { name: "Give 1 session" }));
      expect(screen.getByRole("alert").textContent).toBe(words);

      await user.selectOptions(screen.getByRole("combobox", { name: "Give to" }), "May");
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      await pressAgain(user, "Give 1 session");
      expect(screen.getByRole("alert").textContent).toBe(words);

      await user.click(box("Mar 16, 2026"));
      await user.click(box("Mar 15, 2026"));
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      await pressAgain(user, "Give 1 session");
      expect(screen.getByRole("alert").textContent).toBe(words);
      expect(mockGive).not.toHaveBeenCalled();
    });

    it("is not answered by the second tap of a double tap", async () => {
      const user = await pick(["Mar 19, 2026"], "April");
      await user.dblClick(screen.getByRole("button", { name: "Give 1 session" }));

      expect(screen.getByRole("alert")).toBeInTheDocument();
      expect(mockGive).not.toHaveBeenCalled();
    });

    it("words the question for a single stitch", async () => {
      const user = await pick(["Mar 16, 2026"], "April", [
        {
          ...givenWhole("one", "mar", "2026-03-16"),
          stitchCount: 1,
          parts: [{ partId: "mar", stitches: 1 }],
        },
      ]);
      await user.click(screen.getByRole("button", { name: "Give 1 session" }));

      expect(screen.getByRole("alert").textContent).toBe(
        "This takes 1 stitch from March. Give it anyway?",
      );
    });
  });

  it("gives at once when the part comes to exactly its size", async () => {
    const user = userEvent.setup();
    const [march, ...others] = props.projectTotals.parts;
    render(
      <ProjectSessionsTab
        {...props}
        projectTotals={{
          ...props.projectTotals,
          parts: [{ ...march, stitched: 2200 }, ...others],
        }}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Select" }));
    await user.click(box("Mar 17, 2026"));
    await user.click(screen.getByRole("button", { name: "Give 1 session" }));

    expect(mockGive).toHaveBeenCalledTimes(1);
    expect(toast.success).toHaveBeenCalledWith("1 session given to March");
  });

  it("takes the question back when another part is picked", async () => {
    const user = userEvent.setup();
    render(<ProjectSessionsTab {...props} />);

    await user.click(screen.getByRole("button", { name: "Select" }));
    await user.click(box("Mar 18, 2026"));
    await user.click(box("Mar 17, 2026"));
    await user.click(screen.getByRole("button", { name: "Give 2 sessions" }));
    expect(screen.getByRole("alert")).toBeInTheDocument();

    await user.selectOptions(screen.getByRole("combobox", { name: "Give to" }), "April");

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("keeps her ticks when the save is refused or never answers", async () => {
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    const user = userEvent.setup();
    mockGive.mockResolvedValueOnce({ success: false, error: "Reload the page and try again." });
    mockGive.mockRejectedValueOnce(new Error("offline"));
    render(<ProjectSessionsTab {...props} />);

    await user.click(screen.getByRole("button", { name: "Select" }));
    await user.click(box("Mar 18, 2026"));
    await user.click(screen.getByRole("button", { name: "Give 1 session" }));
    expect(toast.error).toHaveBeenLastCalledWith("Reload the page and try again.");

    await user.click(screen.getByRole("button", { name: "Give 1 session" }));
    expect(toast.error).toHaveBeenLastCalledWith(
      "The sessions could not be given to March. Check your connection and try again.",
    );
    expect(box("Mar 18, 2026")).toBeChecked();
  });
});
