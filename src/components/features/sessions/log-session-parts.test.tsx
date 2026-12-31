import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, userEvent, waitFor, within } from "@/__tests__/test-utils";
import { toast } from "sonner";
import { deviceCalendarDate } from "@/lib/utils/calendar-date";
import type { ActiveProjectForPicker, LoggingPart } from "@/types/session";
import { LogSessionModal } from "./log-session-modal";

const mockCreateSession = vi.fn();
const mockUpdateSession = vi.fn();

vi.mock("@/lib/actions/session-actions", () => ({
  createSession: (...args: unknown[]) => mockCreateSession(...args),
  updateSession: (...args: unknown[]) => mockUpdateSession(...args),
  deleteSession: vi.fn(),
}));
vi.mock("@/lib/actions/storage/upload-actions", () => ({ getPresignedUploadUrl: vi.fn() }));
vi.mock("@/components/features/stats/record-celebration", () => ({ fireCelebration: vi.fn() }));
vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn(), warning: vi.fn() }),
}));

type Figures = Omit<LoggingPart, "id" | "name" | "finished">;
const NO_FIGURES: Figures = {
  stitched: 0,
  untracked: 0,
  size: 0,
  stitchCount: null,
  finishDay: null,
};
/** A part whose size is its own stitch count. */
const counted = (stitchCount: number, stitched: number): Figures => ({
  ...NO_FIGURES,
  stitched,
  size: stitchCount,
  stitchCount,
});
const unfinished = (id: string, name: string, figures: Figures = NO_FIGURES): LoggingPart => ({
  id,
  name,
  finished: false,
  ...figures,
});
const finished = (id: string, name: string): LoggingPart => ({
  id,
  name,
  finished: true,
  ...NO_FIGURES,
});

/** As the server lists them: the last part stitched first, the finished ones at the end. */
const MONTHS = [
  unfinished("mar", "March"),
  unfinished("apr", "April"),
  unfinished("may", "May"),
  unfinished("jun", "June"),
  unfinished("jul", "July"),
  finished("jan", "January"),
  finished("feb", "February"),
];

const MONTHLY: ActiveProjectForPicker = {
  projectId: "monthly",
  chartId: "chart-monthly",
  chartName: "Twelve Months",
  coverThumbnailUrl: null,
  status: "IN_PROGRESS",
  stitchesCompleted: 1000,
  totalStitches: 32_400,
  parts: MONTHS,
};
const TRIO: ActiveProjectForPicker = {
  ...MONTHLY,
  projectId: "trio",
  chartName: "Day of the Dead Trio",
  parts: [unfinished("skull", "Sugar Skull")],
};
const PLAIN: ActiveProjectForPicker = {
  ...MONTHLY,
  projectId: "plain",
  chartName: "Autumn Sampler",
  parts: [],
};

const SHARED = {
  id: "session-1",
  projectId: "monthly",
  date: "2026-04-10",
  stitchCount: 250,
  timeSpentMinutes: null,
  photoKey: null,
  projectName: "Twelve Months",
  parts: [
    { partId: "mar", stitches: 150 },
    { partId: "jan", stitches: 80 },
  ],
};

async function renderBox(overrides: Partial<React.ComponentProps<typeof LogSessionModal>> = {}) {
  const onOpenChange = vi.fn();
  render(
    <LogSessionModal
      isOpen
      onOpenChange={onOpenChange}
      activeProjects={[MONTHLY, TRIO, PLAIN]}
      imageUrls={{}}
      {...overrides}
    />,
  );
  // The dialog takes focus once it has mounted, and anything typed before that goes astray
  const dialog = await screen.findByRole("dialog");
  await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));
  return { user: userEvent.setup(), onOpenChange };
}

const amounts = () =>
  within(screen.getByRole("group", { name: "Stitch Count" })).getAllByRole("spinbutton");
const listed = () => amounts().map((box) => box.getAttribute("aria-label"));
const box = (name: string) => screen.getByRole("spinbutton", { name: `${name} stitches` });
const total = () => screen.getByRole("status", { name: "Total" });

/** Answers the "which part" question a moment after it was asked, as someone who read it would. */
async function leaveWithNoPart(user: ReturnType<typeof userEvent.setup>, button: string) {
  const later = Date.now() + 1000;
  const clock = vi.spyOn(Date, "now").mockReturnValue(later);
  await user.click(screen.getByRole("button", { name: button }));
  clock.mockRestore();
}

async function choose(user: ReturnType<typeof userEvent.setup>, from: string, to: string) {
  await user.click(screen.getByRole("button", { name: from }));
  await user.click(screen.getByRole("button", { name: new RegExp(to) }));
}

beforeEach(() => {
  vi.clearAllMocks();
  mockCreateSession.mockResolvedValue({ success: true, session: { id: "new" }, brokenRecords: [] });
  mockUpdateSession.mockResolvedValue({ success: true, session: { id: "session-1" } });
});

describe("logging to a project with parts", () => {
  it("offers three unfinished parts, the last one stitched first, and no part", async () => {
    await renderBox({ lockedProjectId: "monthly" });

    expect(listed()).toEqual([
      "March stitches",
      "April stitches",
      "May stitches",
      "Not for a part stitches",
    ]);
  });

  it("keeps the rest, and every finished part, behind one line", async () => {
    const { user } = await renderBox({ lockedProjectId: "monthly" });

    await user.click(screen.getByRole("button", { name: "2 more parts · 2 finished" }));

    expect(listed()).toEqual([
      "March stitches",
      "April stitches",
      "May stitches",
      "June stitches",
      "July stitches",
      "January stitches",
      "February stitches",
      "Not for a part stitches",
    ]);
    expect(screen.queryByRole("button", { name: /more parts/ })).not.toBeInTheDocument();
  });

  it("adds 150 and 80 up to one session of 230", async () => {
    const { user } = await renderBox({ lockedProjectId: "monthly" });

    await user.type(box("March"), "150");
    await user.type(box("April"), "80");
    expect(total()).toHaveTextContent("230");
    await user.click(screen.getByRole("button", { name: "Log Stitches" }));

    expect(mockCreateSession).toHaveBeenCalledWith(
      expect.objectContaining({
        stitchCount: 230,
        parts: [
          { partId: "mar", stitches: 150 },
          { partId: "apr", stitches: 80 },
        ],
      }),
    );
  });

  it("logs to no part when that is the only box filled in", async () => {
    const { user } = await renderBox({ lockedProjectId: "monthly" });
    expect(screen.getByRole("button", { name: "Log Stitches" })).toBeDisabled();

    await user.type(box("Not for a part"), "60");
    await user.click(screen.getByRole("button", { name: "Log Stitches" }));
    await leaveWithNoPart(user, "Log With No Part");

    expect(mockCreateSession).toHaveBeenCalledWith(
      expect.objectContaining({ stitchCount: 60, parts: [] }),
    );
  });

  it("asks about going past 100% with the rows' total", async () => {
    const { user } = await renderBox({
      lockedProjectId: "monthly",
      activeProjects: [{ ...MONTHLY, totalStitches: 1200 }],
    });

    await user.type(box("March"), "150");
    await user.type(box("April"), "80");
    await user.click(screen.getByRole("button", { name: "Log Stitches" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("1,230 of 1,200");
    await user.clear(box("April"));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  describe("a finished part whose sessions fell short", () => {
    // 850 logged of 1,000, so 150 of the project's stitches are its top-up
    const FULL = {
      ...MONTHLY,
      stitchesCompleted: 1000,
      totalStitches: 1000,
      parts: [
        {
          ...finished("jan", "January"),
          stitched: 850,
          untracked: 150,
          size: 1000,
          stitchCount: 1000,
          finishDay: "2026-01-31",
        },
      ],
    };

    it("asks nothing about stitches that only fill its top-up in", async () => {
      const { user } = await renderBox({ lockedProjectId: "monthly", activeProjects: [FULL] });
      await user.click(screen.getByRole("button", { name: /1 finished/ }));

      await user.type(box("January"), "150");
      await user.click(screen.getByRole("button", { name: "Log Stitches" }));

      await waitFor(() => expect(mockCreateSession).toHaveBeenCalled());
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("counts only what goes beyond the top-up", async () => {
      const { user } = await renderBox({ lockedProjectId: "monthly", activeProjects: [FULL] });
      await user.click(screen.getByRole("button", { name: /1 finished/ }));

      await user.type(box("January"), "170");
      await user.click(screen.getByRole("button", { name: "Log Stitches" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Twelve Months past 100% — 1,020 of 1,000 stitches.",
      );
    });

    it("lets stitches for no part fill it in too, up to the day it was finished", async () => {
      const finishedToday = {
        ...FULL,
        parts: [{ ...FULL.parts[0], finishDay: deviceCalendarDate() }],
      };
      const { user } = await renderBox({
        lockedProjectId: "monthly",
        activeProjects: [finishedToday],
      });

      await user.type(box("Not for a part"), "150");
      await user.click(screen.getByRole("button", { name: "Log Stitches" }));
      await leaveWithNoPart(user, "Log With No Part");

      await waitFor(() => expect(mockCreateSession).toHaveBeenCalled());
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("asks about stitches for no part logged after that day", async () => {
      const { user } = await renderBox({ lockedProjectId: "monthly", activeProjects: [FULL] });

      await user.type(box("Not for a part"), "150");
      await user.click(screen.getByRole("button", { name: "Log Stitches" }));
      await leaveWithNoPart(user, "Log With No Part");

      expect(await screen.findByRole("alert")).toHaveTextContent("1,150 of 1,000");
    });

    it("gives the top-up back when an edit takes stitches off the part", async () => {
      const { user } = await renderBox({
        lockedProjectId: "monthly",
        activeProjects: [FULL],
        editSession: { ...SHARED, stitchCount: 100, parts: [{ partId: "jan", stitches: 100 }] },
      });

      await user.clear(box("January"));
      await user.type(box("Not for a part"), "30");
      await user.click(screen.getByRole("button", { name: "Save Changes" }));
      await leaveWithNoPart(user, "Save With No Part");

      expect(await screen.findByRole("alert")).toHaveTextContent("1,030 of 1,000");
    });
  });

  describe("a part sized only by its width × height", () => {
    // A SAL's frame: 200 × 300 is the whole design's size, so it says nothing of the frame's own count
    const FRAME: LoggingPart = {
      ...finished("frame", "Frame"),
      stitched: 9000,
      size: 60_000,
      finishDay: "2026-03-31",
    };

    it("is given no top-up when an edit takes stitches off it", async () => {
      const { user } = await renderBox({
        lockedProjectId: "monthly",
        activeProjects: [
          { ...MONTHLY, stitchesCompleted: 9000, totalStitches: 9000, parts: [FRAME] },
        ],
        editSession: { ...SHARED, stitchCount: 100, parts: [{ partId: "frame", stitches: 100 }] },
      });

      await user.clear(box("Frame"));
      await user.type(box("Not for a part"), "100");
      await user.click(screen.getByRole("button", { name: "Save Changes" }));
      await leaveWithNoPart(user, "Save With No Part");

      await waitFor(() => expect(mockUpdateSession).toHaveBeenCalled());
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("still asks past that size, and covers no other part's top-up beyond it", async () => {
      const april: LoggingPart = {
        ...unfinished("apr", "April", { ...NO_FIGURES, stitched: 1700, size: 1800 }),
      };
      const january: LoggingPart = {
        ...finished("jan", "January"),
        ...counted(1000, 0),
        untracked: 1000,
        finishDay: deviceCalendarDate(),
      };
      const { user } = await renderBox({
        lockedProjectId: "monthly",
        activeProjects: [
          { ...MONTHLY, stitchesCompleted: 2700, totalStitches: 3000, parts: [april, january] },
        ],
      });

      await user.type(box("April"), "400");
      await user.click(screen.getByRole("button", { name: "Log Stitches" }));

      const question = await screen.findByRole("alert");
      expect(question).toHaveTextContent("April past 100% — 2,100 of 1,800 stitches.");
      expect(question).toHaveTextContent("Twelve Months past 100% — 3,100 of 3,000 stitches.");
    });
  });

  describe("a part going past its own size", () => {
    const SIZED = {
      ...MONTHLY,
      parts: [
        unfinished("mar", "March", counted(2700, 2600)),
        unfinished("apr", "April", counted(2000, 1950)),
        unfinished("may", "May", { ...NO_FIGURES, stitched: 5000 }),
      ],
    };

    it("asks first, naming the part and its figures, then logs it", async () => {
      const { user } = await renderBox({ lockedProjectId: "monthly", activeProjects: [SIZED] });

      await user.type(box("March"), "180");
      await user.click(screen.getByRole("button", { name: "Log Stitches" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "This takes March past 100% — 2,780 of 2,700 stitches. Log it anyway?",
      );
      expect(mockCreateSession).not.toHaveBeenCalled();

      await user.click(screen.getByRole("button", { name: "Log Anyway" }));
      expect(mockCreateSession).toHaveBeenCalledWith(expect.objectContaining({ stitchCount: 180 }));
    });

    it("asks once about two parts and the project", async () => {
      const { user } = await renderBox({
        lockedProjectId: "monthly",
        activeProjects: [{ ...SIZED, stitchesCompleted: 9550, totalStitches: 9600 }],
      });

      await user.type(box("March"), "180");
      await user.type(box("April"), "80");
      await user.click(screen.getByRole("button", { name: "Log Stitches" }));

      const question = await screen.findByRole("alert");
      expect(question).toHaveTextContent("March past 100% — 2,780 of 2,700 stitches.");
      expect(question).toHaveTextContent("April past 100% — 2,030 of 2,000 stitches.");
      expect(question).toHaveTextContent("Twelve Months past 100% — 9,810 of 9,600 stitches.");
    });

    it("says nothing for a part just reaching its size, one with no size, or one not stitched", async () => {
      const { user } = await renderBox({
        lockedProjectId: "monthly",
        activeProjects: [
          {
            ...SIZED,
            parts: [...SIZED.parts, finished("jan", "January")].map((part) =>
              part.id === "jan" ? { ...part, ...counted(2700, 3000) } : part,
            ),
          },
        ],
      });

      await user.type(box("March"), "100");
      await user.type(box("May"), "300");
      await user.click(screen.getByRole("button", { name: "Log Stitches" }));

      await waitFor(() => expect(mockCreateSession).toHaveBeenCalled());
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("takes the session's own share back out when it is an edit", async () => {
      const { user } = await renderBox({
        lockedProjectId: "monthly",
        activeProjects: [SIZED],
        editSession: { ...SHARED, stitchCount: 150, parts: [{ partId: "mar", stitches: 150 }] },
      });

      await user.clear(box("March"));
      await user.type(box("March"), "250");
      await user.click(screen.getByRole("button", { name: "Save Changes" }));
      await waitFor(() => expect(mockUpdateSession).toHaveBeenCalledTimes(1));

      await user.clear(box("March"));
      await user.type(box("March"), "251");
      await user.click(screen.getByRole("button", { name: "Save Changes" }));
      expect(await screen.findByRole("alert")).toHaveTextContent("2,701 of 2,700");
    });

    it("still passes on the server's word about a project it could not ask about", async () => {
      mockUpdateSession.mockResolvedValue({
        success: true,
        session: { id: "session-1" },
        warning: "overTotal",
      });
      const { user } = await renderBox({
        activeProjects: [],
        editSession: {
          ...SHARED,
          stitchCount: 150,
          parts: [{ partId: "mar", stitches: 150 }],
          projectParts: [unfinished("mar", "March", counted(2700, 2800))],
        },
      });

      await user.click(screen.getByRole("button", { name: "Save Changes" }));
      await user.click(await screen.findByRole("button", { name: "Save Anyway" }));

      await waitFor(() =>
        expect(toast.warning).toHaveBeenCalledWith(expect.stringContaining("past 100%")),
      );
    });
  });

  describe("stitches left beside no part", () => {
    const question = () => screen.queryByRole("group", { name: /^Which part/ });
    const offered = () =>
      within(question()!)
        .getAllByRole("button")
        .map((button) => button.textContent);

    async function leaveForNoPart(
      overrides?: Partial<React.ComponentProps<typeof LogSessionModal>>,
    ) {
      const { user } = await renderBox({ lockedProjectId: "monthly", ...overrides });
      await user.type(box("Not for a part"), "150");
      await user.click(screen.getByRole("button", { name: "Log Stitches" }));
      return user;
    }

    it("asks which part they were for before it saves anything", async () => {
      await leaveForNoPart();

      expect(
        screen.getByRole("group", { name: "Which part were these 150 stitches for?" }),
      ).toHaveFocus();
      expect(offered()).toEqual(["March", "April", "May", "More parts"]);
      expect(mockCreateSession).not.toHaveBeenCalled();
    });

    it("moves them to the part she taps, and then logs as usual", async () => {
      const user = await leaveForNoPart();

      await user.click(within(question()!).getByRole("button", { name: "April" }));

      expect(question()).not.toBeInTheDocument();
      expect(box("April")).toHaveValue(150);
      expect(box("Not for a part")).toHaveValue(null);
      expect(total()).toHaveTextContent("150");
      expect(mockCreateSession).not.toHaveBeenCalled();
      const log = screen.getByRole("button", { name: "Log Stitches" });
      expect(log).toHaveFocus();

      await user.click(log);
      expect(mockCreateSession).toHaveBeenCalledWith(
        expect.objectContaining({
          stitchCount: 150,
          parts: [{ partId: "apr", stitches: 150 }],
        }),
      );
    });

    it("adds them to what that part was given already", async () => {
      const { user } = await renderBox({ lockedProjectId: "monthly" });
      await user.type(box("March"), "100");
      await user.type(box("Not for a part"), "50");
      await user.click(screen.getByRole("button", { name: "Log Stitches" }));

      await user.click(within(question()!).getByRole("button", { name: "March" }));

      expect(box("March")).toHaveValue(150);
    });

    it("offers every other part under More parts, and keeps the one she taps in view", async () => {
      const user = await leaveForNoPart();

      await user.click(within(question()!).getByRole("button", { name: "More parts" }));
      expect(offered()).toEqual(["March", "April", "May", "June", "July", "January", "February"]);
      await user.click(within(question()!).getByRole("button", { name: "January" }));

      expect(box("January")).toHaveValue(150);
      await user.clear(box("January"));
      expect(box("January")).toBeInTheDocument();
    });

    it("offers the finished parts at once where every part is finished", async () => {
      await leaveForNoPart({
        activeProjects: [{ ...MONTHLY, parts: [finished("jan", "January")] }],
      });

      expect(offered()).toEqual(["January"]);
    });

    it("goes back to her typing, and leaves when she changes a number", async () => {
      const user = await leaveForNoPart();

      await user.click(screen.getByRole("button", { name: "Go Back" }));
      expect(question()).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Log Stitches" })).toHaveFocus();
      expect(box("Not for a part")).toHaveValue(150);

      await user.click(screen.getByRole("button", { name: "Log Stitches" }));
      expect(question()).toBeInTheDocument();
      await user.type(box("Not for a part"), "0");
      expect(question()).not.toBeInTheDocument();
      expect(mockCreateSession).not.toHaveBeenCalled();
    });

    it("asks about going past 100% only once she has answered", async () => {
      const user = await leaveForNoPart({
        activeProjects: [{ ...MONTHLY, totalStitches: 1100 }],
      });
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();

      await leaveWithNoPart(user, "Log With No Part");
      expect(await screen.findByRole("alert")).toHaveTextContent("1,150 of 1,100");
      expect(question()).not.toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Log Anyway" }));

      expect(mockCreateSession).toHaveBeenCalledWith(
        expect.objectContaining({ stitchCount: 150, parts: [] }),
      );
    });

    it("is not answered by the second tap of a double tap", async () => {
      const { user } = await renderBox({ lockedProjectId: "monthly" });
      await user.type(box("Not for a part"), "150");

      await user.dblClick(screen.getByRole("button", { name: "Log Stitches" }));

      expect(question()).toBeInTheDocument();
      expect(mockCreateSession).not.toHaveBeenCalled();
    });

    it("words the question for a single stitch", async () => {
      const { user } = await renderBox({ lockedProjectId: "monthly" });
      await user.type(box("Not for a part"), "1");
      await user.click(screen.getByRole("button", { name: "Log Stitches" }));

      expect(
        screen.getByRole("group", { name: "Which part was this stitch for?" }),
      ).toBeInTheDocument();
    });

    it("asks on an edit only when it leaves more to no part than before", async () => {
      const { user } = await renderBox({ lockedProjectId: "monthly", editSession: SHARED });

      await user.clear(box("Not for a part"));
      await user.type(box("Not for a part"), "30");
      await user.click(screen.getByRole("button", { name: "Save Changes" }));
      expect(
        screen.getByRole("group", { name: "Which part were these 30 stitches for?" }),
      ).toBeInTheDocument();

      await user.clear(box("Not for a part"));
      await user.type(box("Not for a part"), "10");
      await user.click(screen.getByRole("button", { name: "Save Changes" }));
      expect(mockUpdateSession.mock.calls[0][1]).toMatchObject({ stitchCount: 240 });
    });
  });

  it("keeps her typing when the save fails", async () => {
    mockCreateSession.mockResolvedValue({ success: false, error: "Failed to create session" });
    const { user, onOpenChange } = await renderBox({ lockedProjectId: "monthly" });

    await user.type(box("March"), "150");
    await user.type(box("April"), "80");
    await user.click(screen.getByRole("button", { name: "Log Stitches" }));

    await waitFor(() => expect(mockCreateSession).toHaveBeenCalled());
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(box("March")).toHaveValue(150);
    expect(box("April")).toHaveValue(80);
  });

  it("clears the rows when she switches project", async () => {
    const { user } = await renderBox();
    await choose(user, "Project", "Twelve Months");
    await user.type(box("March"), "150");
    await user.type(box("Not for a part"), "20");

    await choose(user, "Project", "Day of the Dead Trio");

    expect(listed()).toEqual(["Sugar Skull stitches", "Not for a part stitches"]);
    expect(amounts().map((input) => (input as HTMLInputElement).value)).toEqual(["", ""]);
    expect(total()).toHaveTextContent("0");
  });

  it("keeps the single count on a project with no parts, and sends no list", async () => {
    const { user } = await renderBox({ lockedProjectId: "plain" });

    await user.type(screen.getByLabelText("Stitch Count"), "150");
    await user.click(screen.getByRole("button", { name: "Log Stitches" }));

    expect(screen.queryByRole("group", { name: "Stitch Count" })).not.toBeInTheDocument();
    expect(mockCreateSession.mock.calls[0][0]).toMatchObject({ stitchCount: 150 });
    expect(mockCreateSession.mock.calls[0][0]).not.toHaveProperty("parts");
  });

  it("offers the parts of a project the picker does not carry", async () => {
    await renderBox({
      lockedProjectId: "finished",
      lockedProjectTotals: {
        chartName: "Winter Cottage",
        stitchesCompleted: 900,
        totalStitches: 1000,
        parts: [finished("jan", "January")],
      },
    });

    expect(listed()).toEqual(["Not for a part stitches"]);
    expect(screen.getByRole("button", { name: "1 finished" })).toBeInTheDocument();
  });
});

describe("editing a session shared between parts", () => {
  it("opens on what each part was given, finished ones included, and the rest for no part", async () => {
    await renderBox({ lockedProjectId: "monthly", editSession: SHARED });

    expect(box("March")).toHaveValue(150);
    expect(box("January")).toHaveValue(80);
    expect(box("Not for a part")).toHaveValue(20);
    expect(total()).toHaveTextContent("250");
    expect(screen.getByRole("button", { name: "2 more parts · 1 finished" })).toBeInTheDocument();
  });

  it("sends the same split when nothing in it changed", async () => {
    const { user } = await renderBox({ lockedProjectId: "monthly", editSession: SHARED });

    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(mockUpdateSession).toHaveBeenCalledWith(
      "session-1",
      expect.objectContaining({ stitchCount: 250, parts: SHARED.parts }),
    );
  });

  it("lowers the total by lowering a row", async () => {
    const { user } = await renderBox({ lockedProjectId: "monthly", editSession: SHARED });

    await user.clear(box("March"));
    await user.type(box("March"), "100");
    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(mockUpdateSession.mock.calls[0][1]).toMatchObject({
      stitchCount: 200,
      parts: [
        { partId: "mar", stitches: 100 },
        { partId: "jan", stitches: 80 },
      ],
    });
  });

  it("keeps a finished project's split when only the date is edited, from the Sessions page", async () => {
    const { user } = await renderBox({
      activeProjects: [],
      editSession: { ...SHARED, projectParts: MONTHS },
    });
    expect(box("March")).toHaveValue(150);
    expect(total()).toHaveTextContent("250");

    fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2026-04-09" } });
    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(mockUpdateSession).toHaveBeenCalledWith(
      "session-1",
      expect.objectContaining({ date: "2026-04-09", stitchCount: 250, parts: SHARED.parts }),
    );
  });
});
