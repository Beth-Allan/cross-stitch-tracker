import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, userEvent, waitFor, within } from "@/__tests__/test-utils";
import { createMockPart } from "@/__tests__/mocks";
import { addPart, movePart, removePart, updatePart } from "@/lib/actions/part-actions";
import type { CountDisagreement } from "@/lib/utils/size-category";
import type { PartData } from "@/types/chart";
import { PartsTab } from "./parts-tab";

vi.mock("@/lib/actions/storage/chart-file-actions", () => ({}));
vi.mock("@/lib/actions/storage/upload-actions", () => ({}));
vi.mock("@/lib/actions/supply-actions", () => ({}));
vi.mock("@/lib/actions/part-actions", () => ({
  addPart: vi.fn(),
  changePartColours: vi.fn(),
  addParts: vi.fn(),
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

const JANUARY = createMockPart({ id: "p1", name: "January", stitchCount: 2700 });
const FEBRUARY = createMockPart({
  id: "p2",
  name: "February",
  stitchesWide: 45,
  stitchesHigh: 60,
});
const MARCH = createMockPart({ id: "p3", name: "March" });

function renderTab(
  parts: PartData[],
  {
    justAdded = 0,
    partsExpected = null as number | null,
    disagreement = null as CountDisagreement | null,
  } = {},
) {
  const onAddParts = vi.fn();
  const tab = (shown: PartData[]) => (
    <PartsTab
      projectId="proj-1"
      chartId="chart-1"
      files={[]}
      colours={[]}
      imageUrls={{}}
      parts={shown}
      disagreement={disagreement}
      partsExpected={partsExpected}
      justAdded={justAdded}
      chart={{ stitchCount: 10000, stitchesWide: 200, stitchesHigh: 150, isFormalKit: false }}
      threads={[]}
      onAddParts={onAddParts}
      onFinished={vi.fn()}
    />
  );
  const { rerender } = render(tab(parts));
  return { onAddParts, refresh: (now: PartData[]) => rerender(tab(now)) };
}

const row = (name: string) => screen.getByRole("button", { name: new RegExp(`^\\d+\\s*${name}`) });

beforeEach(() => {
  vi.clearAllMocks();
});

describe("the list", () => {
  it("counts the parts and says each one's size", () => {
    renderTab([JANUARY, FEBRUARY, MARCH]);

    expect(screen.getByText("3 parts")).toBeInTheDocument();
    expect(within(row("January")).getByText("2,700 stitches")).toBeInTheDocument();
    expect(within(row("February")).getByText("2,700 stitches (approx.)")).toBeInTheDocument();
    expect(within(row("March")).getByText("No stitch count yet")).toBeInTheDocument();
  });

  it("says how far each part is, and gives no percentage to one with no size", () => {
    renderTab([
      { ...JANUARY, stitched: 1674 },
      { ...FEBRUARY, stitched: 0 },
      { ...MARCH, stitched: 620 },
    ]);

    expect(within(row("January")).getByText("1,674 of 2,700 stitches")).toBeInTheDocument();
    expect(within(row("January")).getByText("62%")).toBeInTheDocument();
    expect(within(row("February")).getByText("2,700 stitches (approx.)")).toBeInTheDocument();
    expect(within(row("February")).getByText("0%")).toBeInTheDocument();
    expect(
      within(row("March")).getByText("620 stitches · no stitch count yet"),
    ).toBeInTheDocument();
    expect(within(row("March")).queryByText(/%/)).not.toBeInTheDocument();
  });

  it("stops at 100% for a part logged past its size", () => {
    renderTab([{ ...JANUARY, stitched: 2780 }]);

    expect(within(row("January")).getByText("2,780 of 2,700 stitches")).toBeInTheDocument();
    expect(within(row("January")).getByText("100%")).toBeInTheDocument();
  });

  it("reads 1 part for one", () => {
    renderTab([JANUARY]);
    expect(screen.getByText("1 part")).toBeInTheDocument();
  });

  it("offers to add parts when there are none", async () => {
    const { onAddParts } = renderTab([]);

    expect(screen.getByText("No parts yet")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Add parts" }));
    expect(onAddParts).toHaveBeenCalledTimes(1);
  });

  it("says how many were just added", () => {
    renderTab([JANUARY, FEBRUARY, MARCH], { justAdded: 3 });
    expect(screen.getByRole("status")).toHaveTextContent("3 parts added.");
  });

  it("drops the note once the list has changed since", () => {
    renderTab([JANUARY, FEBRUARY], { justAdded: 3 });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});

describe("the notice that her count and the parts disagree", () => {
  const notice = () => screen.queryByText(/^The parts add up to/);

  it("is absent while they agree", () => {
    renderTab([JANUARY, FEBRUARY]);
    expect(notice()).not.toBeInTheDocument();
  });

  it("sits above the count and the list", () => {
    renderTab([JANUARY, FEBRUARY], {
      disagreement: { ownCount: 10000, partsSum: 12400, hasDimensions: true },
    });
    expect(notice()).toHaveTextContent("The parts add up to 12,400 stitches");
    expect(notice()!.compareDocumentPosition(screen.getByText("2 parts"))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });
});

describe("parts still to come", () => {
  async function openAddPart() {
    await userEvent.click(screen.getByRole("button", { name: "Add part" }));
    return screen.findByRole("dialog");
  }

  it("says how many are in, how many are to come, and which one the next is", async () => {
    renderTab([JANUARY, FEBRUARY, MARCH], { partsExpected: 12 });

    expect(screen.getByText("3 of 12 in")).toBeInTheDocument();
    expect(screen.queryByText("3 parts")).not.toBeInTheDocument();
    expect(screen.getByText("9 more to come")).toBeInTheDocument();
    expect(within(await openAddPart()).getByText("Part 4 of 12")).toBeInTheDocument();
  });

  it.each([
    { title: "none is expected", partsExpected: null },
    { title: "all are in", partsExpected: 3 },
    { title: "more are in than expected", partsExpected: 2 },
  ])("counts the parts alone when $title", async ({ partsExpected }) => {
    renderTab([JANUARY, FEBRUARY, MARCH], { partsExpected });

    expect(screen.getByText("3 parts")).toBeInTheDocument();
    expect(screen.queryByText(/ in$/)).not.toBeInTheDocument();
    expect(screen.queryByText(/more to come/)).not.toBeInTheDocument();
    expect(within(await openAddPart()).queryByText(/^Part \d+ of/)).not.toBeInTheDocument();
  });
});

describe("one part, open", () => {
  it("unfolds where it is, with its size, and folds again", async () => {
    renderTab([JANUARY, FEBRUARY]);
    expect(row("February")).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(row("February"));
    expect(row("February")).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(/from 45w × 60h/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add exact count" })).toBeInTheDocument();

    await userEvent.click(row("February"));
    expect(row("February")).toHaveAttribute("aria-expanded", "false");
  });

  const panelOf = (name: string) =>
    within(document.getElementById(row(name).getAttribute("aria-controls")!)!);

  it("shows its progress and what was stitched", async () => {
    renderTab([{ ...JANUARY, stitched: 1674 }]);
    await userEvent.click(row("January"));

    expect(panelOf("January").getByRole("progressbar")).toHaveAttribute("aria-valuenow", "62");
    expect(panelOf("January").getByText("1,674 stitches · 62%")).toBeInTheDocument();
  });

  it("says why there is no percentage when it has no size", async () => {
    renderTab([{ ...MARCH, stitched: 620 }]);
    await userEvent.click(row("March"));

    expect(panelOf("March").queryByRole("progressbar")).not.toBeInTheDocument();
    expect(panelOf("March").getByText("620 stitches")).toBeInTheDocument();
    expect(panelOf("March").getByText("No percentage until it has a size")).toBeInTheDocument();
  });

  it("saves a new name and an exact count", async () => {
    vi.mocked(updatePart).mockResolvedValue({ success: true });
    renderTab([JANUARY, FEBRUARY]);

    await userEvent.click(row("February"));
    await userEvent.click(screen.getByRole("button", { name: "Add exact count" }));
    const name = screen.getByLabelText("Name");
    await userEvent.clear(name);
    await userEvent.type(name, "Winter");
    await userEvent.type(screen.getByLabelText("Stitch count"), "2650");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(updatePart).toHaveBeenCalledWith("proj-1", "p2", {
      name: "Winter",
      stitchCount: 2650,
    });
    await waitFor(() => expect(screen.queryByLabelText("Name")).not.toBeInTheDocument());
  });

  it("sends only the name she changed, even once the page shows a size set in another tab", async () => {
    vi.mocked(updatePart).mockResolvedValue({ success: true });
    const { refresh } = renderTab([MARCH]);
    await userEvent.click(row("March"));
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));

    refresh([{ ...MARCH, stitchCount: 2700 }]);
    await userEvent.type(screen.getByLabelText("Name"), " 31");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(updatePart).toHaveBeenCalledTimes(1));
    expect(vi.mocked(updatePart).mock.calls[0]).toStrictEqual([
      "proj-1",
      "p3",
      { name: "March 31" },
    ]);
  });

  it("takes a figure back that a save whose answer was lost may have left there", async () => {
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    vi.mocked(updatePart).mockRejectedValueOnce(new Error("offline"));
    vi.mocked(updatePart).mockResolvedValue({ success: true });
    renderTab([MARCH]);
    await userEvent.click(row("March"));
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    await userEvent.type(screen.getByLabelText("Stitch count"), "26500");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByRole("alert");

    await userEvent.clear(screen.getByLabelText("Stitch count"));
    await userEvent.click(await screen.findByRole("button", { name: "Save" }));

    await waitFor(() => expect(updatePart).toHaveBeenCalledTimes(2));
    expect(vi.mocked(updatePart).mock.calls[1]).toStrictEqual([
      "proj-1",
      "p3",
      { stitchCount: null },
    ]);
  });

  it("can clear a size", async () => {
    vi.mocked(updatePart).mockResolvedValue({ success: true });
    renderTab([JANUARY]);

    await userEvent.click(row("January"));
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    await userEvent.clear(screen.getByLabelText("Stitch count"));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(updatePart).toHaveBeenCalledWith("proj-1", "p1", { stitchCount: null });
  });

  it.each([
    [
      "refused",
      () => vi.mocked(updatePart).mockResolvedValue({ success: false, error: "Part not found" }),
      "Part not found",
    ],
    [
      "lost",
      () => vi.mocked(updatePart).mockRejectedValue(new Error("offline")),
      "Something went wrong. Please try again.",
    ],
  ])("keeps her typing when the save is %s", async (_, arrange, message) => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    arrange();
    renderTab([MARCH]);

    await userEvent.click(row("March"));
    await userEvent.click(screen.getByRole("button", { name: "Add a size" }));
    await userEvent.type(screen.getByLabelText("Width"), "80");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(screen.getByLabelText("Width")).toHaveValue(80);
    quiet.mockRestore();
  });

  it("keeps her typing when the row is folded and opened again", async () => {
    renderTab([MARCH]);

    await userEvent.click(row("March"));
    await userEvent.click(screen.getByRole("button", { name: "Add a size" }));
    await userEvent.type(screen.getByLabelText("Width"), "80");
    await userEvent.click(row("March"));
    await userEvent.click(row("March"));

    expect(screen.getByLabelText("Width")).toHaveValue(80);
  });
});

describe("a size the browser cannot take", () => {
  // Safari hands over "2,750" as an empty box, so without the browser's own check it would save as none
  it("is stopped at the box when editing, and the saved size is left alone", async () => {
    renderTab([JANUARY]);
    await userEvent.click(row("January"));
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    await userEvent.clear(screen.getByLabelText("Stitch count"));
    await userEvent.type(screen.getByLabelText("Stitch count"), "-5");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(updatePart).not.toHaveBeenCalled();
  });

  it("is stopped at the box when adding one", async () => {
    renderTab([JANUARY]);
    await userEvent.click(screen.getByRole("button", { name: "Add part" }));
    const dialog = await screen.findByRole("dialog");
    await userEvent.type(within(dialog).getByLabelText("Width"), "-5");
    await userEvent.click(within(dialog).getByRole("button", { name: "Add part" }));

    expect(addPart).not.toHaveBeenCalled();
  });
});

describe("moving a part", () => {
  const PARTS = [JANUARY, FEBRUARY, MARCH];

  async function askToMove(name: string) {
    await userEvent.click(row(name));
    await userEvent.click(screen.getByRole("button", { name: "Move" }));
    return screen.findByRole("dialog");
  }
  const places = (dialog: HTMLElement) =>
    within(dialog)
      .getAllByRole("radio")
      .map((radio) => (radio as HTMLInputElement).labels![0].textContent);

  it.each([
    { name: "January", offered: ["2After February", "3After March"] },
    { name: "February", offered: ["1First", "3After March"] },
    { name: "March", offered: ["1First", "2After January"] },
  ])("offers $name every place but its own, with the number it would have", async (each) => {
    renderTab(PARTS);
    expect(places(await askToMove(each.name))).toEqual(each.offered);
  });

  it("moves it after the part she picks", async () => {
    vi.mocked(movePart).mockResolvedValue({ success: true });
    renderTab(PARTS);
    const dialog = await askToMove("March");

    expect(within(dialog).getByRole("button", { name: "Move" })).toBeDisabled();
    await userEvent.click(within(dialog).getByRole("radio", { name: /After January/ }));
    await userEvent.click(within(dialog).getByRole("button", { name: "Move" }));

    expect(movePart).toHaveBeenCalledWith("proj-1", "p3", { afterPartId: "p1" });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("moves it to the front by keyboard alone", async () => {
    vi.mocked(movePart).mockResolvedValue({ success: true });
    renderTab(PARTS);
    const dialog = await askToMove("March");

    within(dialog).getByRole("radio", { name: /First/ }).focus();
    await userEvent.keyboard(" {Enter}");

    expect(movePart).toHaveBeenCalledWith("proj-1", "p3", { afterPartId: null });
  });

  it("stays open and says so when it fails", async () => {
    vi.mocked(movePart).mockResolvedValue({ success: false, error: "Failed to move part" });
    renderTab(PARTS);
    const dialog = await askToMove("March");
    await userEvent.click(within(dialog).getByRole("radio", { name: /First/ }));
    await userEvent.click(within(dialog).getByRole("button", { name: "Move" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Failed to move part");
    expect(within(dialog).getByRole("radio", { name: /First/ })).toBeChecked();
  });

  it("is not offered for a project's only part", async () => {
    renderTab([JANUARY]);
    await userEvent.click(row("January"));
    expect(screen.queryByRole("button", { name: "Move" })).not.toBeInTheDocument();
  });
});

describe("removing a part", () => {
  async function askToRemove() {
    renderTab([JANUARY]);
    await userEvent.click(row("January"));
    await userEvent.click(screen.getByRole("button", { name: "Remove part" }));
    return screen.findByRole("dialog");
  }

  it("asks first, then removes it", async () => {
    vi.mocked(removePart).mockResolvedValue({ success: true });
    const dialog = await askToRemove();

    expect(dialog).toHaveTextContent("Remove January?");
    expect(removePart).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole("button", { name: "Remove part" }));
    expect(removePart).toHaveBeenCalledWith("proj-1", "p1");
  });

  it("stays open and says so when it fails", async () => {
    vi.mocked(removePart).mockResolvedValue({ success: false, error: "Failed to remove part" });
    const dialog = await askToRemove();

    await userEvent.click(within(dialog).getByRole("button", { name: "Remove part" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Failed to remove part");
  });

  it("opens clean after a failure she backed out of", async () => {
    vi.mocked(removePart).mockResolvedValue({ success: false, error: "Failed to remove part" });
    const dialog = await askToRemove();
    await userEvent.click(within(dialog).getByRole("button", { name: "Remove part" }));
    await within(dialog).findByRole("alert");
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    await userEvent.click(screen.getByRole("button", { name: "Remove part" }));
    const reopened = await screen.findByRole("dialog");
    expect(within(reopened).queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("one more, the month after", () => {
  it("opens with the next name in the pattern and adds it with its size", async () => {
    vi.mocked(addPart).mockResolvedValue({ success: true });
    renderTab([JANUARY, FEBRUARY, MARCH]);

    await userEvent.click(screen.getByRole("button", { name: "Add part" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByLabelText("Name")).toHaveValue("April");
    await userEvent.type(within(dialog).getByLabelText("Stitch count"), "3100");
    await userEvent.click(within(dialog).getByRole("button", { name: "Add part" }));

    expect(addPart).toHaveBeenCalledWith("proj-1", {
      name: "April",
      stitchCount: 3100,
      stitchesWide: null,
      stitchesHigh: null,
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("keeps her typing when the save fails", async () => {
    vi.mocked(addPart).mockResolvedValue({ success: false, error: "Failed to add part" });
    renderTab([MARCH]);

    await userEvent.click(screen.getByRole("button", { name: "Add part" }));
    const dialog = await screen.findByRole("dialog");
    await userEvent.type(within(dialog).getByLabelText("Name"), " showers");
    await userEvent.click(within(dialog).getByRole("button", { name: "Add part" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Failed to add part");
    expect(within(dialog).getByLabelText("Name")).toHaveValue("April showers");
  });

  it("opens clean after a failure she cancelled", async () => {
    vi.mocked(addPart).mockResolvedValue({ success: false, error: "Failed to add part" });
    renderTab([MARCH]);

    await userEvent.click(screen.getByRole("button", { name: "Add part" }));
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(within(dialog).getByRole("button", { name: "Add part" }));
    await within(dialog).findByRole("alert");
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    await userEvent.click(screen.getByRole("button", { name: "Add part" }));
    const reopened = await screen.findByRole("dialog");
    expect(within(reopened).queryByRole("alert")).not.toBeInTheDocument();
  });
});
