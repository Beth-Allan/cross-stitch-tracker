import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, userEvent, waitFor } from "@/__tests__/test-utils";
import { createMockPart } from "@/__tests__/mocks";
import { finishPart, finishParts, finishProject } from "@/lib/actions/part-actions";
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

const JANUARY = createMockPart({
  id: "jan",
  name: "January",
  finishedAt: new Date("2026-02-01T18:00:00Z"),
  finishDate: new Date("2026-01-31T00:00:00Z"),
});
const FEBRUARY = createMockPart({ id: "feb", name: "February" });
const MARCH = createMockPart({ id: "mar", name: "March" });
const APRIL = createMockPart({ id: "apr", name: "April" });

const SOME = [JANUARY, FEBRUARY, MARCH, APRIL];

/** The tab with the offer's box beside it, as the project's page holds them. */
function Page({ parts, onProjectFinished }: { parts: PartData[]; onProjectFinished: () => void }) {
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
        onFinished={onProjectFinished}
      />
    </>
  );
}

function renderTab(parts = SOME) {
  const onProjectFinished = vi.fn();
  const { rerender } = render(<Page parts={parts} onProjectFinished={onProjectFinished} />);
  const show = (next: PartData[]) =>
    rerender(<Page parts={next} onProjectFinished={onProjectFinished} />);
  return { onProjectFinished, show };
}

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const tick = (name: string) => screen.getByRole("checkbox", { name: `Select ${name}` });
const dateBox = () => screen.getByLabelText("Finish date (optional)");

async function pickFebruaryAndMarch() {
  await userEvent.click(button("Select"));
  await userEvent.click(tick("February"));
  await userEvent.click(tick("March"));
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-04-02T18:00:00Z") });
  vi.mocked(finishParts).mockResolvedValue({ success: true, projectOffer: null });
  vi.mocked(finishProject).mockResolvedValue({ success: true });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("finishing several parts from Select", () => {
  it("gives every unfinished part a tick box, and a finished one none", async () => {
    renderTab();
    await userEvent.click(button("Select"));

    expect(screen.getAllByRole("checkbox")).toHaveLength(3);
    expect(screen.queryByRole("checkbox", { name: "Select January" })).not.toBeInTheDocument();
    expect(screen.getByText("Finished Jan 31, 2026")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /March/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add part" })).not.toBeInTheDocument();
  });

  it("starts with nothing ticked, no date, and nothing to press", async () => {
    renderTab();
    await userEvent.click(button("Select"));

    expect(screen.getByRole("status")).toHaveTextContent("0 selected");
    expect(dateBox()).toHaveValue("");
    expect(button("Mark finished")).toBeDisabled();
  });

  it("finishes the ones ticked with one date, then closes", async () => {
    renderTab();
    await pickFebruaryAndMarch();
    expect(screen.getByRole("status")).toHaveTextContent("2 selected");
    fireEvent.change(dateBox(), { target: { value: "2026-03-31" } });

    await userEvent.click(button("Mark 2 finished"));

    expect(finishParts).toHaveBeenCalledTimes(1);
    expect(finishParts).toHaveBeenCalledWith("proj-1", {
      partIds: ["feb", "mar"],
      finishDate: "2026-03-31",
    });
    await waitFor(() => expect(screen.queryByRole("checkbox")).not.toBeInTheDocument());
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("finishes them with no date, and says what they will read", async () => {
    renderTab();
    await pickFebruaryAndMarch();
    expect(screen.getByText("No date. They will read “Finished · no date”.")).toBeInTheDocument();

    await userEvent.click(button("Mark 2 finished"));

    expect(finishParts).toHaveBeenCalledWith("proj-1", {
      partIds: ["feb", "mar"],
      finishDate: null,
    });
  });

  it("refuses a day after her own today", async () => {
    renderTab();
    await pickFebruaryAndMarch();
    fireEvent.change(dateBox(), { target: { value: "2026-04-03" } });
    await userEvent.click(button("Mark 2 finished"));

    expect(screen.getByRole("alert")).toHaveTextContent("Finish date cannot be in the future");
    expect(finishParts).not.toHaveBeenCalled();
  });

  it("keeps her ticks and says so when it is refused", async () => {
    vi.mocked(finishParts).mockResolvedValue({ success: false, error: "The parts have changed." });
    renderTab();
    await pickFebruaryAndMarch();
    await userEvent.click(button("Mark 2 finished"));

    expect(await screen.findByRole("alert")).toHaveTextContent("The parts have changed.");
    expect(tick("February")).toBeChecked();
  });

  it("changes nothing on Cancel, and forgets the ticks", async () => {
    renderTab();
    await pickFebruaryAndMarch();
    await userEvent.click(button("Cancel"));
    expect(finishParts).not.toHaveBeenCalled();

    await userEvent.click(button("Select"));
    expect(screen.getByRole("status")).toHaveTextContent("0 selected");
  });

  it("is not offered once every part is finished", () => {
    renderTab([JANUARY]);
    expect(screen.queryByRole("button", { name: "Select" })).not.toBeInTheDocument();
  });

  it("keeps an edit in progress on an open part", async () => {
    renderTab();
    await userEvent.click(button(/^(\d+\s*)?March/));
    await userEvent.click(button("Edit"));
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "March at sea" } });

    await userEvent.click(button("Select"));
    expect(screen.queryByRole("textbox", { name: "Name" })).not.toBeInTheDocument();
    await userEvent.click(button("Cancel"));

    expect(screen.getByLabelText("Name")).toHaveValue("March at sea");
  });
});

describe("a finish step left open on a part", () => {
  it("closes once the part is finished from Select, so it cannot replace the date", async () => {
    const { show } = renderTab();
    await userEvent.click(button(/^(\d+\s*)?February/));
    await userEvent.click(button("Mark finished"));
    expect(screen.getByText("Finish February")).toBeInTheDocument();
    await pickFebruaryAndMarch();
    await userEvent.click(button("Mark 2 finished"));

    const finished = { finishedAt: new Date("2026-04-02T18:00:00Z"), finishDate: null };
    show([JANUARY, { ...FEBRUARY, ...finished }, { ...MARCH, ...finished }, APRIL]);

    expect(button(/^(\d+\s*)?February/)).toHaveTextContent("Finished · no date");
    expect(screen.queryByText("When February was finished")).not.toBeInTheDocument();
  });
});

describe("the offer to finish the project", () => {
  async function finishTheLast(finishDate: string | null = "2026-03-31") {
    vi.mocked(finishParts).mockResolvedValue({ success: true, projectOffer: { finishDate } });
    const view = renderTab();
    await pickFebruaryAndMarch();
    await userEvent.click(button("Mark 2 finished"));
    await screen.findByRole("dialog");
    return view;
  }

  it("asks in a box, with the date filled in", async () => {
    await finishTheLast();
    expect(screen.getByRole("dialog")).toHaveTextContent("Mark Twelve Months finished too?");
    expect(dateBox()).toHaveValue("2026-03-31");
    expect(finishProject).not.toHaveBeenCalled();
  });

  it("comes after one part finished by itself too", async () => {
    vi.mocked(finishPart).mockResolvedValue({
      success: true,
      projectOffer: { finishDate: "2026-04-02" },
    });
    renderTab([JANUARY, FEBRUARY]);
    await userEvent.click(button(/^(\d+\s*)?February/));
    await userEvent.click(button("Mark finished"));
    await userEvent.click(button("Mark finished"));

    expect(await screen.findByRole("dialog")).toHaveTextContent("Mark Twelve Months finished too?");
  });

  it("finishes the project on yes, and tells the page", async () => {
    const { onProjectFinished } = await finishTheLast();
    await userEvent.click(button("Mark project finished"));

    expect(finishProject).toHaveBeenCalledWith("proj-1", { finishDate: "2026-03-31" });
    await waitFor(() => expect(onProjectFinished).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("takes no date when she clears it", async () => {
    await finishTheLast();
    await userEvent.click(button("Clear date"));
    await userEvent.click(button("Mark project finished"));
    expect(finishProject).toHaveBeenCalledWith("proj-1", { finishDate: null });
  });

  it("changes nothing on Not now", async () => {
    const { onProjectFinished } = await finishTheLast();
    await userEvent.click(button("Not now"));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(finishProject).not.toHaveBeenCalled();
    expect(onProjectFinished).not.toHaveBeenCalled();
  });

  it("stays open and says so when it fails", async () => {
    vi.mocked(finishProject).mockResolvedValue({ success: false, error: "Project not found" });
    const { onProjectFinished } = await finishTheLast();
    await userEvent.click(button("Mark project finished"));

    expect(await screen.findByRole("alert")).toHaveTextContent("Project not found");
    expect(onProjectFinished).not.toHaveBeenCalled();
  });
});
