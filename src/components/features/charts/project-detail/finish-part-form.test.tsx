import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, userEvent, waitFor } from "@/__tests__/test-utils";
import { createMockPart } from "@/__tests__/mocks";
import { finishPart, undoFinishPart } from "@/lib/actions/part-actions";
import type { PartData } from "@/types/chart";
import { PartsTab } from "./parts-tab";

vi.mock("@/lib/actions/storage/chart-file-actions", () => ({}));
vi.mock("@/lib/actions/storage/upload-actions", () => ({}));
vi.mock("@/lib/actions/supply-actions", () => ({}));
vi.mock("@/lib/actions/part-actions", () => ({
  addPart: vi.fn(),
  changePartColours: vi.fn(),
  finishPart: vi.fn(),
  finishParts: vi.fn(),
  finishProject: vi.fn(),
  followPartsSum: vi.fn(),
  keepOwnCount: vi.fn(),
  movePart: vi.fn(),
  removePart: vi.fn(),
  undoFinishPart: vi.fn(),
  updatePart: vi.fn(),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const MARKED = new Date("2026-04-02T18:00:00Z");
const MARCH = createMockPart({ id: "mar", name: "March", stitchCount: 2700, stitched: 2480 });
const FINISHED = createMockPart({
  ...MARCH,
  finishedAt: MARKED,
  finishDate: new Date("2026-03-28T00:00:00Z"),
  untracked: 220,
});
const UNDATED = createMockPart({ ...FINISHED, finishDate: null });

function renderTab(parts: PartData[]) {
  render(
    <PartsTab
      projectId="proj-1"
      chartId="chart-1"
      files={[]}
      colours={[]}
      imageUrls={{}}
      parts={parts}
      disagreement={null}
      partsExpected={null}
      justAdded={0}
      chart={{ stitchCount: 10000, stitchesWide: 200, stitchesHigh: 150, isFormalKit: false }}
      threads={[]}
      onAddParts={vi.fn()}
      onFinished={vi.fn()}
    />,
  );
}

const row = () => screen.getByRole("button", { name: /^(\d+\s*)?March/ });
const button = (name: string) => screen.getByRole("button", { name });

async function open(part: PartData) {
  renderTab([part]);
  await userEvent.click(row());
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-04-02T18:00:00Z") });
  vi.mocked(finishPart).mockResolvedValue({ success: true, projectOffer: null });
  vi.mocked(undoFinishPart).mockResolvedValue({ success: true });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("a finished part in the list", () => {
  it("is counted, says its date, and reads 100% whatever was logged", () => {
    renderTab([FINISHED, createMockPart({ id: "apr", name: "April" })]);
    expect(screen.getByText("2 parts · 1 finished")).toBeInTheDocument();
    expect(row()).toHaveTextContent("Finished Mar 28, 2026");
    expect(row()).toHaveTextContent("100%");
  });

  it("says when it has no date", () => {
    renderTab([UNDATED]);
    expect(row()).toHaveTextContent("Finished · no date");
  });

  it("gives no percentage without a size", () => {
    renderTab([createMockPart({ ...FINISHED, stitchCount: null, untracked: 0 })]);
    expect(row()).not.toHaveTextContent("%");
  });
});

describe("a finished part, open", () => {
  it("names the stitches its sessions fell short by", async () => {
    await open(FINISHED);
    expect(screen.getByText("2,700 · 100%")).toBeInTheDocument();
    expect(screen.getByText("2,480 logged in sessions, 220 untracked")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Mark finished" })).not.toBeInTheDocument();
  });

  it("names none untracked when stitches for no part cover them", async () => {
    await open(createMockPart({ ...FINISHED, untracked: 0 }));
    expect(screen.getByText("2,480 logged in sessions")).toBeInTheDocument();
  });

  it("reads 100% with none untracked when it has only a width × height", async () => {
    const byDimensions = { stitchCount: null, stitchesWide: 200, stitchesHigh: 300 };
    await open(createMockPart({ ...FINISHED, ...byDimensions, stitched: 9000, untracked: 0 }));
    expect(screen.getByText("60,000 · 100%")).toBeInTheDocument();
    expect(screen.getByText("9,000 logged in sessions")).toBeInTheDocument();
  });

  it("adds nothing under the figure when it was logged in full", async () => {
    await open(createMockPart({ ...FINISHED, stitched: 2700, untracked: 0 }));
    expect(screen.queryByText(/logged in sessions/)).not.toBeInTheDocument();
  });

  it("undoes the finish, and says so when it cannot", async () => {
    vi.mocked(undoFinishPart).mockResolvedValueOnce({ success: false, error: "Part not found" });
    await open(FINISHED);

    await userEvent.click(button("Undo finish"));

    expect(undoFinishPart).toHaveBeenCalledWith("proj-1", "mar");
    expect(await screen.findByRole("alert")).toHaveTextContent("Part not found");
  });
});

describe("marking a part finished", () => {
  it("asks for the date in place, filled in with today", async () => {
    await open(MARCH);
    expect(screen.getByText("Not yet")).toBeInTheDocument();

    await userEvent.click(button("Mark finished"));
    expect(screen.getByText("Finish March")).toBeInTheDocument();
    expect(screen.getByLabelText("Finish date (optional)")).toHaveValue("2026-04-02");
    expect(finishPart).not.toHaveBeenCalled();

    await userEvent.click(button("Mark finished"));
    expect(finishPart).toHaveBeenCalledWith("proj-1", "mar", { finishDate: "2026-04-02" });
    await waitFor(() => expect(screen.queryByText("Finish March")).not.toBeInTheDocument());
  });

  it("can be saved with the date cleared, and says the box is empty", async () => {
    await open(MARCH);
    await userEvent.click(button("Mark finished"));

    await userEvent.click(button("Clear date"));

    expect(screen.getByText("No date. It will read “Finished · no date”.")).toBeInTheDocument();
    await userEvent.click(button("Mark finished"));
    expect(finishPart).toHaveBeenCalledWith("proj-1", "mar", { finishDate: null });
  });

  it("refuses a day after her own today", async () => {
    await open(MARCH);
    await userEvent.click(button("Mark finished"));
    fireEvent.change(screen.getByLabelText("Finish date (optional)"), {
      target: { value: "2026-04-03" },
    });

    await userEvent.click(button("Mark finished"));

    expect(screen.getByRole("alert")).toHaveTextContent("Finish date cannot be in the future");
    expect(finishPart).not.toHaveBeenCalled();
  });

  it("stays open and says so when it fails", async () => {
    vi.mocked(finishPart).mockResolvedValue({ success: false, error: "Part not found" });
    await open(MARCH);
    await userEvent.click(button("Mark finished"));
    await userEvent.click(button("Mark finished"));

    expect(await screen.findByRole("alert")).toHaveTextContent("Part not found");
    expect(screen.getByText("Finish March")).toBeInTheDocument();
  });

  it("changes nothing on Cancel", async () => {
    await open(MARCH);
    await userEvent.click(button("Mark finished"));
    await userEvent.click(button("Cancel"));

    expect(finishPart).not.toHaveBeenCalled();
    expect(screen.getByText("Not yet")).toBeInTheDocument();
  });
});

describe("the date afterwards", () => {
  it("can be added to a part finished without one, starting empty", async () => {
    await open(UNDATED);
    expect(screen.getByText("Finished, no date")).toBeInTheDocument();

    await userEvent.click(button("Add date"));
    const box = screen.getByLabelText("Finish date (optional)");
    expect(box).toHaveValue("");
    fireEvent.change(box, { target: { value: "2026-03-30" } });
    await userEvent.click(button("Save"));

    expect(finishPart).toHaveBeenCalledWith("proj-1", "mar", {
      finishDate: "2026-03-30",
      changesDate: true,
    });
  });

  it("can be changed", async () => {
    await open(FINISHED);
    await userEvent.click(button("Change date"));
    expect(screen.getByLabelText("Finish date (optional)")).toHaveValue("2026-03-28");
  });
});

describe("removing a part whose stitches the project counts", () => {
  const april = createMockPart({ id: "apr", name: "April", stitchCount: 1000 });

  it("says a finished part's untracked stitches go with it, and progress may drop further", async () => {
    renderTab([FINISHED, { ...april, finishedAt: MARKED, untracked: 1000 }]);
    await userEvent.click(row());
    await userEvent.click(screen.getAllByRole("button", { name: "Remove part" })[0]);
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent(
      "Its 220 untracked stitches go with it. The project's progress can drop further, since its stitches may then count for another part.",
    );
    expect(dialog).not.toHaveTextContent("stays as it is");
  });

  it("says progress can drop when its sessions could cover another part's untracked ones", async () => {
    renderTab([MARCH, { ...april, finishedAt: MARKED, untracked: 1000 }]);
    await userEvent.click(row());
    await userEvent.click(screen.getAllByRole("button", { name: "Remove part" })[0]);
    expect(await screen.findByRole("dialog")).toHaveTextContent(
      "The project's progress can drop, since its stitches may then count for another part.",
    );
  });

  it("says so too for a finished part that stitches for no part had covered", async () => {
    renderTab([
      { ...FINISHED, stitched: 0, untracked: 0 },
      { ...april, finishedAt: MARKED, untracked: 1000 },
    ]);
    await userEvent.click(row());
    await userEvent.click(screen.getAllByRole("button", { name: "Remove part" })[0]);
    expect(await screen.findByRole("dialog")).toHaveTextContent(
      "The project's progress can drop, since its stitches may then count for another part.",
    );
  });

  it("does not say so for one with only a width × height, which nothing covers", async () => {
    renderTab([
      {
        ...FINISHED,
        stitchCount: null,
        stitchesWide: 45,
        stitchesHigh: 60,
        stitched: 0,
        untracked: 0,
      },
      { ...april, finishedAt: MARKED, untracked: 1000 },
    ]);
    await userEvent.click(row());
    await userEvent.click(screen.getAllByRole("button", { name: "Remove part" })[0]);
    expect(await screen.findByRole("dialog")).toHaveTextContent(
      "Everything else on the project stays as it is.",
    );
  });

  it("names only the part's own when no other part could use its stitches", async () => {
    await open(FINISHED);
    await userEvent.click(button("Remove part"));
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("Its 220 untracked stitches go with it. This cannot");
  });

  it("promises nothing else changes when nothing else does", async () => {
    renderTab([MARCH, april]);
    await userEvent.click(row());
    await userEvent.click(screen.getAllByRole("button", { name: "Remove part" })[0]);
    expect(await screen.findByRole("dialog")).toHaveTextContent(
      "Everything else on the project stays as it is.",
    );
  });
});
