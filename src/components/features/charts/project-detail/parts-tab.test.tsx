import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, userEvent, waitFor, within } from "@/__tests__/test-utils";
import { createMockPart } from "@/__tests__/mocks";
import { addPart, removePart, updatePart } from "@/lib/actions/part-actions";
import type { PartData } from "@/types/chart";
import { PartsTab } from "./parts-tab";

vi.mock("@/lib/actions/part-actions", () => ({
  addPart: vi.fn(),
  addParts: vi.fn(),
  removePart: vi.fn(),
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
  { justAdded = 0, partsExpected = null as number | null } = {},
) {
  const onAddParts = vi.fn();
  render(
    <PartsTab
      projectId="proj-1"
      parts={parts}
      partsExpected={partsExpected}
      justAdded={justAdded}
      onAddParts={onAddParts}
    />,
  );
  return { onAddParts };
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
      stitchesWide: 45,
      stitchesHigh: 60,
    });
    await waitFor(() => expect(screen.queryByLabelText("Name")).not.toBeInTheDocument());
  });

  it("can clear a size", async () => {
    vi.mocked(updatePart).mockResolvedValue({ success: true });
    renderTab([JANUARY]);

    await userEvent.click(row("January"));
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    await userEvent.clear(screen.getByLabelText("Stitch count"));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(updatePart).toHaveBeenCalledWith("proj-1", "p1", {
      name: "January",
      stitchCount: null,
      stitchesWide: null,
      stitchesHigh: null,
    });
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
