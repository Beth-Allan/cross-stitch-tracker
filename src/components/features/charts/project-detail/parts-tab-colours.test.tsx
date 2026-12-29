import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, userEvent, waitFor, within } from "@/__tests__/test-utils";
import { createMockPart } from "@/__tests__/mocks";
import { addPart, changePartColours, updatePart } from "@/lib/actions/part-actions";
import type { PartData } from "@/types/chart";
import type { ProjectColour } from "./part-colours";
import { PartsTab } from "./parts-tab";

vi.mock("@/lib/actions/part-actions", () => ({
  addPart: vi.fn(),
  changePartColours: vi.fn(),
  removePart: vi.fn(),
  updatePart: vi.fn(),
}));
vi.mock("@/lib/actions/storage/chart-file-actions", () => ({}));
vi.mock("@/lib/actions/storage/upload-actions", () => ({}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const COLOURS: ProjectColour[] = [
  { id: "black", code: "310", name: "Black", brand: null, hexColor: "#000000" },
  { id: "red", code: "321", name: "Red", brand: null, hexColor: "#c72b3b" },
  { id: "teal", code: "3808", name: "Teal", brand: null, hexColor: "#366970" },
];
const JANUARY = createMockPart({ id: "p1", name: "January", colourIds: ["black", "teal"] });
const FEBRUARY = createMockPart({ id: "p2", name: "February", colourIds: ["red"] });
const MARCH = createMockPart({ id: "p3", name: "March" });
const NO_SIZE = { stitchCount: null, stitchesWide: null, stitchesHigh: null };

function renderTab(parts: PartData[] = [JANUARY, FEBRUARY, MARCH], colours = COLOURS) {
  render(
    <PartsTab
      projectId="proj-1"
      chartId="chart-1"
      parts={parts}
      files={[]}
      colours={colours}
      imageUrls={{}}
      disagreement={null}
      partsExpected={null}
      justAdded={0}
      onAddParts={vi.fn()}
      onFinished={vi.fn()}
    />,
  );
}

const row = (name: string) => screen.getByRole("button", { name: new RegExp(`^\\d+\\s*${name}`) });
const panelOf = (name: string) =>
  within(document.getElementById(row(name).getAttribute("aria-controls")!)!);
const press = async (name: string, button: string) =>
  userEvent.click(panelOf(name).getByRole("button", { name: button }));
const box = async () => within(await screen.findByRole("dialog"));
const ticked = (within: { getAllByRole: typeof screen.getAllByRole }) =>
  within
    .getAllByRole("checkbox")
    .filter((tick) => (tick as HTMLInputElement).checked)
    .map((tick) => tick.closest("label")?.textContent);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(addPart).mockResolvedValue({ success: true });
  vi.mocked(changePartColours).mockResolvedValue({ success: true });
  vi.mocked(updatePart).mockResolvedValue({ success: true });
});

describe("an open part's Colours line", () => {
  it("says how many of the project's colours the part uses", async () => {
    renderTab();
    await userEvent.click(row("January"));
    await userEvent.click(row("March"));

    expect(panelOf("January").getByText("2 of the project's 3")).toBeInTheDocument();
    expect(panelOf("March").getByText("None of the project's 3")).toBeInTheDocument();
  });

  it("makes the part the same as the one before it", async () => {
    renderTab();
    await userEvent.click(row("February"));
    await press("February", "Same as January");

    expect(changePartColours).toHaveBeenCalledWith("proj-1", "p2", {
      colourIds: ["black", "teal"],
      untickedColourIds: ["red"],
    });
  });

  it("offers no copy to the first part, nor of a part with no colours", async () => {
    renderTab([MARCH, JANUARY]);
    await userEvent.click(row("March"));
    await userEvent.click(row("January"));

    expect(screen.queryByRole("button", { name: /^Same as/ })).not.toBeInTheDocument();
  });

  it("gives the part all the project's colours, ticking only what it lacks", async () => {
    renderTab();
    await userEvent.click(row("January"));
    await press("January", "All colours");

    expect(changePartColours).toHaveBeenCalledWith("proj-1", "p1", { colourIds: ["red"] });
  });

  it("saves nothing when the part has them all already", async () => {
    renderTab([{ ...JANUARY, colourIds: ["black", "red", "teal"] }]);
    await userEvent.click(row("January"));
    await press("January", "All colours");

    expect(changePartColours).not.toHaveBeenCalled();
  });

  it("says why a tap did not save", async () => {
    vi.mocked(changePartColours).mockResolvedValue({ success: false, error: "A colour has gone." });
    renderTab();
    await userEvent.click(row("March"));
    await press("March", "All colours");

    expect(await panelOf("March").findByRole("alert")).toHaveTextContent("A colour has gone.");
  });

  it("holds Edit and the finish step back until a tap has saved", async () => {
    let answer!: (result: { success: true }) => void;
    vi.mocked(changePartColours).mockReturnValue(new Promise((resolve) => (answer = resolve)));
    renderTab();
    await userEvent.click(row("March"));
    await press("March", "All colours");

    const button = (name: string) => panelOf("March").getByRole("button", { name });
    for (const name of ["Edit", "Mark finished", "Add a size"]) {
      expect(button(name)).toBeDisabled();
    }
    await act(async () => answer({ success: true }));
    for (const name of ["Edit", "Mark finished", "Add a size"]) {
      expect(button(name)).toBeEnabled();
    }
  });

  it("drops a refusal once she opens the box to try again", async () => {
    vi.mocked(changePartColours).mockResolvedValueOnce({ success: false, error: "No luck." });
    renderTab();
    await userEvent.click(row("March"));
    await press("March", "All colours");
    expect(await panelOf("March").findByRole("alert")).toHaveTextContent("No luck.");

    await press("March", "Choose");
    await userEvent.click((await box()).getByRole("button", { name: "All colours" }));
    await userEvent.click((await box()).getByRole("button", { name: "Done" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(panelOf("March").queryByRole("alert")).not.toBeInTheDocument();
  });

  it("offers nothing to tick on a project with no colours", async () => {
    renderTab([JANUARY, FEBRUARY], []);
    await userEvent.click(row("February"));

    expect(panelOf("February").getByText("No colours on the project yet")).toBeInTheDocument();
    expect(panelOf("February").queryByRole("button", { name: "Choose" })).not.toBeInTheDocument();
  });
});

describe("the colours box", () => {
  async function choose(name: string) {
    await userEvent.click(row(name));
    await press(name, "Choose");
    return box();
  }

  it("ticks what the part uses, and counts as she goes", async () => {
    renderTab();
    const colours = await choose("January");

    expect(colours.getByText("January's colours")).toBeInTheDocument();
    expect(ticked(colours)).toEqual(["310Black", "3808Teal"]);
    expect(colours.getByText("2 of 3 ticked")).toBeInTheDocument();

    await userEvent.click(colours.getByRole("checkbox", { name: /321/ }));
    expect(colours.getByText("3 of 3 ticked")).toBeInTheDocument();
    expect(changePartColours).not.toHaveBeenCalled();
  });

  it("saves only what changed, on Done", async () => {
    renderTab();
    const colours = await choose("January");
    await userEvent.click(colours.getByRole("checkbox", { name: /321/ }));
    await userEvent.click(colours.getByRole("checkbox", { name: /310/ }));
    await userEvent.click(colours.getByRole("button", { name: "Done" }));

    expect(changePartColours).toHaveBeenCalledWith("proj-1", "p1", {
      colourIds: ["red"],
      untickedColourIds: ["black"],
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("has the three shortcuts, which only fill in the ticks", async () => {
    renderTab();
    const colours = await choose("February");

    await userEvent.click(colours.getByRole("button", { name: "Same as January" }));
    expect(ticked(colours)).toEqual(["310Black", "3808Teal"]);
    await userEvent.click(colours.getByRole("button", { name: "All colours" }));
    expect(ticked(colours)).toEqual(["310Black", "321Red", "3808Teal"]);
    await userEvent.click(colours.getByRole("button", { name: "None" }));
    expect(ticked(colours)).toEqual([]);
    expect(changePartColours).not.toHaveBeenCalled();
  });

  it("drops the ticks on Cancel", async () => {
    renderTab();
    const colours = await choose("January");
    await userEvent.click(colours.getByRole("button", { name: "None" }));
    await userEvent.click(colours.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await press("January", "Choose");

    expect(ticked(await box())).toEqual(["310Black", "3808Teal"]);
    expect(changePartColours).not.toHaveBeenCalled();
  });

  it("stays open with her ticks when the save is refused", async () => {
    vi.mocked(changePartColours).mockResolvedValue({ success: false, error: "A colour has gone." });
    renderTab();
    const colours = await choose("January");
    await userEvent.click(colours.getByRole("button", { name: "None" }));
    await userEvent.click(colours.getByRole("button", { name: "Done" }));

    expect(await colours.findByRole("alert")).toHaveTextContent("A colour has gone.");
    expect(ticked(colours)).toEqual([]);
  });

  it("tells two brands' colours of one number apart", async () => {
    renderTab(
      [MARCH],
      [
        { id: "a", code: "310", name: "Black", brand: "DMC", hexColor: "#000000" },
        { id: "b", code: "310", name: "Black", brand: "Kreinik", hexColor: null },
      ],
    );
    const colours = await choose("March");

    expect(colours.getByRole("checkbox", { name: /310.*DMC/ })).toBeInTheDocument();
    expect(colours.getByRole("checkbox", { name: /310.*Kreinik/ })).toBeInTheDocument();
  });
});

describe("Edit's Colours", () => {
  const save = () => userEvent.click(screen.getByRole("button", { name: "Save" }));

  it("waits for Save, and sends what changed with the rest", async () => {
    renderTab();
    await userEvent.click(row("February"));
    await press("February", "Edit");
    await press("February", "Same as January");

    expect(panelOf("February").getByText("2 of the project's 3")).toBeInTheDocument();
    expect(updatePart).not.toHaveBeenCalled();

    await save();
    await waitFor(() =>
      expect(updatePart).toHaveBeenCalledWith("proj-1", "p2", {
        name: "February",
        ...NO_SIZE,
        colourIds: ["black", "teal"],
        untickedColourIds: ["red"],
      }),
    );
    expect(changePartColours).not.toHaveBeenCalled();
  });

  it("takes the box's ticks without saving or closing the form", async () => {
    renderTab();
    await userEvent.click(row("March"));
    await press("March", "Edit");
    expect(
      panelOf("March").getByText("None chosen yet. Leave this until you have the key if you like."),
    ).toBeInTheDocument();

    await press("March", "Choose");
    const colours = await box();
    await userEvent.click(colours.getByRole("checkbox", { name: /321/ }));
    await userEvent.click(colours.getByRole("button", { name: "Done" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(panelOf("March").getByText("1 of the project's 3")).toBeInTheDocument();
    expect(updatePart).not.toHaveBeenCalled();
    expect(changePartColours).not.toHaveBeenCalled();
  });

  it("sends nothing about colours she left alone", async () => {
    renderTab();
    await userEvent.click(row("January"));
    await press("January", "Edit");
    await save();

    await waitFor(() =>
      expect(updatePart).toHaveBeenCalledWith("proj-1", "p1", { name: "January", ...NO_SIZE }),
    );
  });
});

describe("Add part's Colours", () => {
  async function openAdd() {
    await userEvent.click(screen.getByRole("button", { name: "Add part" }));
    return box();
  }
  const add = async (within: Awaited<ReturnType<typeof box>>) =>
    userEvent.click(within.getByRole("button", { name: "Add part" }));
  const sent = () => vi.mocked(addPart).mock.calls[0][1].colourIds;

  it("starts on the last part's colours", async () => {
    renderTab([JANUARY, FEBRUARY]);
    const form = await openAdd();

    expect(form.getByRole("radio", { name: "Same as February" })).toBeChecked();
    await add(form);
    await waitFor(() => expect(addPart).toHaveBeenCalled());
    expect(sent()).toEqual(["red"]);
  });

  it("can take all the project's colours, or leave them for later", async () => {
    renderTab([JANUARY, FEBRUARY]);
    const form = await openAdd();
    await userEvent.click(form.getByRole("radio", { name: "All the project's colours" }));
    await add(form);
    await waitFor(() => expect(addPart).toHaveBeenCalled());
    expect(sent()).toEqual(["black", "red", "teal"]);
  });

  it("starts on choosing later when the last part has no colours", async () => {
    renderTab();
    const form = await openAdd();

    expect(form.queryByRole("radio", { name: "Same as March" })).not.toBeInTheDocument();
    expect(form.getByRole("radio", { name: "I'll choose later" })).toBeChecked();
    await add(form);
    await waitFor(() => expect(addPart).toHaveBeenCalled());
    expect(sent()).toBeUndefined();
  });

  it("asks nothing on a project with no colours", async () => {
    renderTab([MARCH], []);
    expect((await openAdd()).queryByRole("radio")).not.toBeInTheDocument();
  });
});

describe("what else says colours", () => {
  it("says the ticks go with a removed part, and the colours stay", async () => {
    renderTab();
    await userEvent.click(row("January"));
    await press("January", "Remove part");

    expect((await box()).getByText(/Its colour ticks go too/)).toHaveTextContent(
      "the colours stay on the project's Supplies list",
    );
  });
});
