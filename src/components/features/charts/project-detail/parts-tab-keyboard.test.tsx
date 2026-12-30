import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, userEvent, waitFor } from "@/__tests__/test-utils";
import { createMockPart } from "@/__tests__/mocks";
import { finishPart, finishParts, undoFinishPart, updatePart } from "@/lib/actions/part-actions";
import type { PartData } from "@/types/chart";
import { FinishProjectDialog, type ProjectOffer } from "./finish-project-dialog";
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

const MARCH = createMockPart({ id: "mar", name: "March", stitchCount: 2700 });
const APRIL = createMockPart({ id: "apr", name: "April", stitchCount: 2700 });
const finished = (part: PartData): PartData => ({
  ...part,
  finishedAt: new Date("2026-04-02T18:00:00Z"),
  finishDate: new Date("2026-03-28T00:00:00Z"),
});

function Page({ parts }: { parts: PartData[] }) {
  const [offer, setOffer] = useState<ProjectOffer | null>(null);
  return (
    <>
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
        onFinished={setOffer}
      />
      <FinishProjectDialog
        projectId="proj-1"
        projectName="Twelve Months"
        offer={offer}
        onClose={() => setOffer(null)}
        onFinished={vi.fn()}
      />
    </>
  );
}

function renderTab(parts: PartData[]) {
  const { rerender } = render(<Page parts={parts} />);
  return { show: (next: PartData[]) => rerender(<Page parts={next} />) };
}

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const row = () => button(/^(\d+\s*)?March/);

async function press(name: string | RegExp) {
  button(name).focus();
  await userEvent.keyboard("{Enter}");
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(finishPart).mockResolvedValue({ success: true, projectOffer: null });
  vi.mocked(finishParts).mockResolvedValue({ success: true, projectOffer: null });
  vi.mocked(undoFinishPart).mockResolvedValue({ success: true });
  vi.mocked(updatePart).mockResolvedValue({ success: true });
});

/** Where everything on the page is, as jsdom lays nothing out: its window is 768 tall. */
function placeAt(top: number) {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, top, 300, 60),
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the page while a save is on its way", () => {
  it.each([
    ["stays put for the ticked parts when she has scrolled away", -900, true],
    ["may scroll to Select when the bar is in view", 100, false],
  ])("%s", async (_, top, preventScroll) => {
    renderTab([MARCH, APRIL]);
    await press("Select");
    await userEvent.click(screen.getByRole("checkbox", { name: "Select March" }));
    placeAt(top);
    const focus = vi.spyOn(HTMLElement.prototype, "focus");

    await userEvent.click(button("Mark 1 finished"));

    await waitFor(() => expect(button("Select")).toHaveFocus());
    expect(focus).toHaveBeenLastCalledWith({ preventScroll });
  });

  it("stays put for one part's finish step when she has scrolled away", async () => {
    renderTab([MARCH]);
    await press(/^(\d+\s*)?March/);
    await press("Mark finished");
    placeAt(-900);
    const focus = vi.spyOn(HTMLElement.prototype, "focus");

    await userEvent.click(button("Mark finished"));

    await waitFor(() => expect(row()).toHaveFocus());
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: true });
  });
});

describe("the keyboard's place around Select", () => {
  const bar = () => screen.getByRole("form", { name: "Finish parts together" });

  it("goes to the bar, whose date box is next, and back to Select on Cancel", async () => {
    renderTab([MARCH, APRIL]);

    await press("Select");
    expect(bar()).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByLabelText("Finish date (optional)")).toHaveFocus();

    await press("Cancel");
    expect(button("Select")).toHaveFocus();
  });

  it("goes back to Select once the ticked parts are finished", async () => {
    renderTab([MARCH, APRIL]);
    await press("Select");
    await userEvent.click(screen.getByRole("checkbox", { name: "Select March" }));

    await press("Mark 1 finished");

    await waitFor(() => expect(button("Select")).toHaveFocus());
  });

  it("goes to Add part when none is left to select", async () => {
    const { show } = renderTab([MARCH]);
    await press("Select");
    await userEvent.click(screen.getByRole("checkbox", { name: "Select March" }));

    await press("Mark 1 finished");
    await waitFor(() => expect(button("Add part")).toHaveFocus());

    show([finished(MARCH)]);
    expect(button("Add part")).toHaveFocus();
  });

  it("leaves her where she is when an open part's finish step closes with it", async () => {
    const { show } = renderTab([MARCH, APRIL]);
    await press(/^(\d+\s*)?March/);
    await press("Mark finished");
    await press("Select");
    await userEvent.click(screen.getByRole("checkbox", { name: "Select March" }));

    await press("Mark 1 finished");
    show([finished(MARCH), APRIL]);

    await waitFor(() => expect(button("Select")).toHaveFocus());
  });
});

describe("the keyboard's place in an open part", () => {
  it("goes to the finish step, and back to Mark finished on Cancel", async () => {
    renderTab([MARCH]);
    await press(/^(\d+\s*)?March/);

    await press("Mark finished");
    expect(screen.getByRole("form", { name: "Finish March" })).toHaveFocus();

    await press("Cancel");
    expect(button("Mark finished")).toHaveFocus();
  });

  it("goes to the part's row once it is finished, whenever the list hears of it", async () => {
    const { show } = renderTab([MARCH]);
    await press(/^(\d+\s*)?March/);
    await press("Mark finished");

    await press("Mark finished");
    await waitFor(() => expect(row()).toHaveFocus());

    show([finished(MARCH)]);
    expect(row()).toHaveFocus();
  });

  it("goes back to the row when she says Not now to finishing the project", async () => {
    vi.mocked(finishPart).mockResolvedValue({ success: true, projectOffer: { finishDate: null } });
    const { show } = renderTab([MARCH]);
    await press(/^(\d+\s*)?March/);
    await press("Mark finished");
    await press("Mark finished");
    const notNow = await screen.findByRole("button", { name: "Not now" });
    show([finished(MARCH)]);

    await userEvent.click(notNow);

    await waitFor(() => expect(row()).toHaveFocus());
  });

  it("goes back to the date's link after changing it or not", async () => {
    renderTab([finished(MARCH)]);
    await press(/^(\d+\s*)?March/);

    await press("Change date");
    await press("Cancel");
    expect(button("Change date")).toHaveFocus();

    await press("Change date");
    await press("Save");
    await waitFor(() => expect(button("Change date")).toHaveFocus());
  });

  it("goes to the row when a finish is undone", async () => {
    let answer = () => {};
    vi.mocked(undoFinishPart).mockReturnValue(
      new Promise((resolve) => {
        answer = () => resolve({ success: true });
      }),
    );
    renderTab([finished(MARCH)]);
    await press(/^(\d+\s*)?March/);

    await press("Undo finish");
    // A browser takes the focus from a button that is disabled while it saves; jsdom does not
    button("Undoing...").blur();
    answer();

    await waitFor(() => expect(row()).toHaveFocus());
  });

  it("goes back to Edit after Save and after Cancel", async () => {
    renderTab([MARCH]);
    await press(/^(\d+\s*)?March/);

    await press("Edit");
    await press("Cancel");
    expect(button("Edit")).toHaveFocus();

    await press("Edit");
    await press("Save");
    await waitFor(() => expect(button("Edit")).toHaveFocus());
  });

  it("stays with whatever she went on to while the save was on its way", async () => {
    let answer = () => {};
    vi.mocked(finishPart).mockReturnValue(
      new Promise((resolve) => {
        answer = () => resolve({ success: true, projectOffer: null });
      }),
    );
    renderTab([MARCH, APRIL]);
    await press(/^(\d+\s*)?March/);
    await press("Mark finished");
    await press("Mark finished");
    await press(/^(\d+\s*)?April/);

    answer();

    await waitFor(() => expect(screen.queryByText("Finish March")).not.toBeInTheDocument());
    expect(button(/^(\d+\s*)?April/)).toHaveFocus();
  });

  it("goes to the date's group on Clear date, never into the box Safari would draw today in", async () => {
    renderTab([MARCH]);
    await press(/^(\d+\s*)?March/);
    await press("Mark finished");

    await press("Clear date");
    expect(screen.getByRole("group", { name: "Finish date" })).toHaveFocus();
    expect(screen.getByRole("group", { name: "Finish date" })).toHaveAccessibleDescription(
      "No date. It will read “Finished · no date”.",
    );

    await userEvent.tab();
    expect(screen.getByLabelText("Finish date (optional)")).toHaveFocus();
  });
});
