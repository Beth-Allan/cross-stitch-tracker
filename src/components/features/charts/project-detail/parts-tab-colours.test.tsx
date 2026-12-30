import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, userEvent, waitFor, within } from "@/__tests__/test-utils";
import { createMockPart } from "@/__tests__/mocks";
import { addPart, changePartColours, updatePart } from "@/lib/actions/part-actions";
import {
  addBeadToProject,
  addThreadToProject,
  createAndAddThread,
  getSupplyBrands,
  updateProjectSupplyQuantity,
} from "@/lib/actions/supply-actions";
import type { SupplySearchResult } from "@/components/features/supply-table";
import type { PartData } from "@/types/chart";
import type { ProjectColour } from "./part-colours";
import { PartsTab } from "./parts-tab";

vi.mock("@/lib/actions/part-actions", () => ({
  addPart: vi.fn(),
  changePartColours: vi.fn(),
  removePart: vi.fn(),
  updatePart: vi.fn(),
}));
vi.mock("@/lib/actions/supply-actions", () => ({
  addBeadToProject: vi.fn(),
  addSpecialtyToProject: vi.fn(),
  addThreadToProject: vi.fn(),
  createAndAddThread: vi.fn(),
  getSupplyBrands: vi.fn(),
  updateProjectSupplyQuantity: vi.fn(),
}));
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("@/lib/actions/storage/chart-file-actions", () => ({}));
vi.mock("@/lib/actions/storage/upload-actions", () => ({}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const COLOURS: ProjectColour[] = [
  {
    id: "black",
    supplyId: "t-310",
    code: "310",
    name: "Black",
    brand: null,
    hexColor: "#000000",
    takesStitches: true,
  },
  {
    id: "red",
    supplyId: "t-321",
    code: "321",
    name: "Red",
    brand: null,
    hexColor: "#c72b3b",
    takesStitches: true,
  },
  {
    id: "teal",
    supplyId: "t-3808",
    code: "3808",
    name: "Teal",
    brand: null,
    hexColor: "#366970",
    takesStitches: true,
  },
];
const JANUARY = createMockPart({ id: "p1", name: "January", colourIds: ["black", "teal"] });
const FEBRUARY = createMockPart({ id: "p2", name: "February", colourIds: ["red"] });
const MARCH = createMockPart({ id: "p3", name: "March" });
const supply = (over: Partial<SupplySearchResult>): SupplySearchResult => ({
  id: "t-415",
  type: "THREAD",
  code: "415",
  name: "Pearl Gray",
  brandName: "DMC",
  lineName: null,
  brandId: "dmc",
  hexColor: "#c9c9c9",
  line: null,
  ...over,
});
/** Every supply Beth has, as the search is sent it */
const CATALOGUE = [
  supply({ id: "t-310", code: "310", name: "Black" }),
  supply({}),
  supply({ id: "k-415", code: "4150", name: "Blue", brandName: "Anchor", brandId: "anchor" }),
  supply({ id: "b-123", type: "BEAD", code: "00123", name: "Cream", brandId: "mh" }),
];
const GRAY: ProjectColour = {
  id: "gray",
  supplyId: "t-415",
  code: "415",
  name: "Pearl Gray",
  brand: null,
  hexColor: "#c9c9c9",
  takesStitches: true,
};
const NO_SIZE = { stitchCount: null, stitchesWide: null, stitchesHigh: null };

function renderTab(parts: PartData[] = [JANUARY, FEBRUARY, MARCH], colours = COLOURS) {
  const tab = (shown: ProjectColour[]) => (
    <PartsTab
      projectId="proj-1"
      chartId="chart-1"
      parts={parts}
      files={[]}
      colours={shown}
      imageUrls={{}}
      disagreement={null}
      partsExpected={null}
      justAdded={0}
      chart={{ stitchCount: 10000, stitchesWide: 200, stitchesHigh: 150, isFormalKit: false }}
      threads={[]}
      onAddParts={vi.fn()}
      onFinished={vi.fn()}
    />
  );
  const { rerender } = render(tab(colours));
  /** The page as the refresh after an add brings it back */
  return { refreshedWith: (added: ProjectColour) => rerender(tab([...colours, added])) };
}

const row = (name: string) => screen.getByRole("button", { name: new RegExp(`^\\d+\\s*${name}`) });
const panelOf = (name: string) =>
  within(document.getElementById(row(name).getAttribute("aria-controls")!)!);
const press = async (name: string, button: string) =>
  userEvent.click(panelOf(name).getByRole("button", { name: button }));
const box = async () => within(await screen.findByRole("dialog"));
type Within = Awaited<ReturnType<typeof box>>;
/** A save holds the buttons until it has settled, a moment after its answer or refusal shows */
const settled = (within: Within, button: string) =>
  waitFor(() => expect(within.getByRole("button", { name: button })).toBeEnabled());
/** The box's answer line is always there, "Adding..." while a colour joins, so wait for its words */
const says = (within: Within, words: string) =>
  waitFor(() => expect(within.getByRole("status")).toHaveTextContent(words));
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
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json(CATALOGUE)),
  );
});

afterEach(() => vi.unstubAllGlobals());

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
    await settled(panelOf("March"), "Edit");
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

    await settled(panelOf("March"), "Choose");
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
    for (const name of [/^Same as/, "All colours"]) {
      expect(panelOf("February").queryByRole("button", { name })).not.toBeInTheDocument();
    }
    await press("February", "Choose");
    expect((await box()).queryByRole("checkbox")).not.toBeInTheDocument();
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
        {
          id: "a",
          supplyId: "t-1",
          code: "310",
          name: "Black",
          brand: "DMC",
          hexColor: "#000000",
          takesStitches: true,
        },
        {
          id: "b",
          supplyId: "t-2",
          code: "310",
          name: "Black",
          brand: "Kreinik",
          hexColor: null,
          takesStitches: true,
        },
      ],
    );
    const colours = await choose("March");

    expect(colours.getByRole("checkbox", { name: /310.*DMC/ })).toBeInTheDocument();
    expect(colours.getByRole("checkbox", { name: /310.*Kreinik/ })).toBeInTheDocument();
  });
});

describe("a colour's stitches in one part", () => {
  const BEAD: ProjectColour = {
    id: "bead",
    supplyId: "b-123",
    code: "00123",
    name: "Cream",
    brand: null,
    hexColor: null,
    takesStitches: false,
  };
  const COUNTED = createMockPart({
    ...JANUARY,
    colourIds: ["black", "teal", "bead"],
    colourStitches: { black: 420 },
  });
  const stitches = (code: string) =>
    screen.queryByRole("spinbutton", { name: `Stitches of ${code} in January` });

  async function choose() {
    await userEvent.click(row("January"));
    await press("January", "Choose");
    return box();
  }

  it("has a box on each ticked thread, filled where she has typed one", async () => {
    renderTab([COUNTED, FEBRUARY], [...COLOURS, BEAD]);
    const colours = await choose();

    expect(stitches("310")).toHaveValue(420);
    expect(stitches("3808")).toHaveValue(null);
    expect(stitches("321")).not.toBeInTheDocument();
    expect(stitches("00123")).not.toBeInTheDocument();
    expect(
      colours.getByText(
        "Type the stitches where the pattern gives them for this part. Leave a box empty where it doesn't.",
      ),
    ).toBeInTheDocument();

    await userEvent.click(colours.getByRole("checkbox", { name: /321/ }));
    expect(stitches("321")).toBeInTheDocument();
  });

  it("saves only the counts that changed, one taken back included", async () => {
    renderTab([COUNTED], COLOURS);
    const colours = await choose();
    await userEvent.clear(stitches("310")!);
    await userEvent.type(stitches("3808")!, "96");
    await userEvent.click(colours.getByRole("button", { name: "Done" }));

    expect(changePartColours).toHaveBeenCalledWith("proj-1", "p1", {
      stitches: [
        { colourId: "black", stitchCount: null },
        { colourId: "teal", stitchCount: 96 },
      ],
    });
  });

  it("saves nothing for counts left as they were, nor for a colour unticked", async () => {
    renderTab([COUNTED], COLOURS);
    const colours = await choose();
    await userEvent.type(stitches("3808")!, "96");
    await userEvent.click(colours.getByRole("checkbox", { name: /3808/ }));
    await userEvent.click(colours.getByRole("button", { name: "Done" }));

    expect(changePartColours).toHaveBeenCalledWith("proj-1", "p1", {
      untickedColourIds: ["teal"],
    });
  });

  it("holds Done on a figure no count can be", async () => {
    renderTab([COUNTED], COLOURS);
    const colours = await choose();
    await userEvent.type(stitches("3808")!, "9.5");
    await userEvent.click(colours.getByRole("button", { name: "Done" }));

    expect(await colours.findByRole("alert")).toHaveTextContent(
      "3808: Stitches must be a whole number.",
    );
    await waitFor(() => expect(stitches("3808")).toBeEnabled());
    await userEvent.clear(stitches("3808")!);
    await userEvent.type(stitches("3808")!, "2147483648");
    await userEvent.click(colours.getByRole("button", { name: "Done" }));

    expect(await colours.findByText(/3808: Stitches is too big to save/)).toBeInTheDocument();

    expect(changePartColours).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("opens the box instead when one tap would take a typed count away", async () => {
    renderTab([FEBRUARY, COUNTED], COLOURS);
    await userEvent.click(row("January"));
    await press("January", "Same as February");

    expect(changePartColours).not.toHaveBeenCalled();
    const colours = await box();
    expect(ticked(colours)).toEqual(["321Red"]);
    await userEvent.click(colours.getByRole("button", { name: "Done" }));
    expect(changePartColours).toHaveBeenCalledWith("proj-1", "p1", {
      colourIds: ["red"],
      untickedColourIds: ["black", "teal", "bead"],
    });
  });

  it("in Edit too, opens the box when one tap would take a typed count away", async () => {
    renderTab([FEBRUARY, COUNTED], COLOURS);
    await userEvent.click(row("January"));
    await press("January", "Edit");
    await press("January", "Same as February");

    expect(ticked(await box())).toEqual(["321Red"]);
    await userEvent.click((await box()).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await press("January", "Save");
    await waitFor(() =>
      expect(updatePart).toHaveBeenCalledWith("proj-1", "p1", { name: "January", ...NO_SIZE }),
    );
  });

  it("in Edit, keeps them in the form until Save", async () => {
    renderTab([COUNTED], COLOURS);
    await userEvent.click(row("January"));
    await press("January", "Edit");
    await press("January", "Choose");
    const colours = await box();
    await userEvent.type(stitches("3808")!, "96");
    // The form shows no counts. A tick kept with one does show, so the test can see both arrive.
    await userEvent.click(colours.getByRole("checkbox", { name: /321/ }));
    await userEvent.click(colours.getByRole("button", { name: "Done" }));
    expect(updatePart).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(await panelOf("January").findByText("3 of the project's 3")).toBeInTheDocument();
    await press("January", "Save");

    await waitFor(() =>
      expect(updatePart).toHaveBeenCalledWith("proj-1", "p1", {
        name: "January",
        ...NO_SIZE,
        colourIds: ["red"],
        stitches: [{ colourId: "teal", stitchCount: 96 }],
      }),
    );
  });

  it("says a removed part's stitches go, and the skeins with them", async () => {
    renderTab([COUNTED], COLOURS);
    await userEvent.click(row("January"));
    await press("January", "Remove part");

    expect(
      (await box()).getByText(/any skeins worked out from their stitches change/),
    ).toBeInTheDocument();
  });
});

describe("a colour not on the project yet", () => {
  // Only what the box reads of a saved row; the actions answer with all of it
  const added = (id: string) => ({ success: true, record: { id } }) as never;
  const search = () => screen.getByRole("combobox", { name: "A colour not on the project yet" });
  const find = async (text: string) => {
    await userEvent.type(search(), text);
    return within(await screen.findByRole("listbox"));
  };
  const done = async () => userEvent.click((await box()).getByRole("button", { name: "Done" }));

  async function choose(name: string) {
    await userEvent.click(row(name));
    await press(name, "Choose");
    return box();
  }

  it("joins the project's list, and is ticked with the rest on Done", async () => {
    vi.mocked(addThreadToProject).mockResolvedValue(added("gray"));
    const { refreshedWith } = renderTab();
    const colours = await choose("January");
    await userEvent.click((await find("415")).getByRole("option", { name: /Pearl Gray/ }));

    expect(addThreadToProject).toHaveBeenCalledWith(
      expect.objectContaining({ projectId: "proj-1", threadId: "t-415" }),
    );
    await says(colours, "415 Pearl Gray is on the project's Supplies list now, and ticked here.");
    expect(refresh).toHaveBeenCalled();
    expect(search()).toHaveValue("");

    refreshedWith(GRAY);
    expect(ticked(colours)).toEqual(["310Black", "3808Teal", "415Pearl Gray"]);
    expect(changePartColours).not.toHaveBeenCalled();

    await done();
    expect(changePartColours).toHaveBeenCalledWith("proj-1", "p1", { colourIds: ["gray"] });
  });

  it("lists every match under its brand, one the project has included", async () => {
    renderTab();
    await choose("January");
    const list = await find("4");

    expect(list.getByRole("group", { name: "DMC" })).toBeInTheDocument();
    expect(list.getByRole("group", { name: "Anchor" })).toBeInTheDocument();
    await userEvent.clear(search());
    expect((await find("310")).getByRole("option")).toHaveTextContent("310 · BlackOn the project");
  });

  it("only ticks a colour that is on the project already", async () => {
    renderTab();
    const colours = await choose("February");
    await userEvent.click((await find("310")).getByRole("option"));

    await says(colours, "310 Black was on the project already. It's ticked here.");
    expect(ticked(colours)).toEqual(["310Black", "321Red"]);
    expect(addThreadToProject).not.toHaveBeenCalled();
  });

  it("adds a bead as a bead", async () => {
    vi.mocked(addBeadToProject).mockResolvedValue(added("cream"));
    renderTab();
    const colours = await choose("March");
    await userEvent.click(screen.getByRole("radio", { name: "Beads" }));
    await userEvent.click((await find("123")).getByRole("option"));
    await waitFor(() =>
      expect(addBeadToProject).toHaveBeenCalledWith(
        expect.objectContaining({ projectId: "proj-1", beadId: "b-123" }),
      ),
    );
    await says(colours, "00123 Cream is on the project's Supplies list now");
    await done();

    expect(changePartColours).toHaveBeenCalledWith("proj-1", "p3", { colourIds: ["cream"] });
  });

  it("picks with the keyboard, and Escape clears the search before it closes the box", async () => {
    vi.mocked(addThreadToProject).mockResolvedValue(added("gray"));
    renderTab();
    await choose("March");
    await find("415");
    await userEvent.keyboard("{Escape}");
    expect(search()).toHaveValue("");

    await find("415");
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await waitFor(() => expect(addThreadToProject).toHaveBeenCalledTimes(1));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("keeps her ticks when the add is refused, and says why", async () => {
    vi.mocked(addThreadToProject).mockResolvedValue({
      success: false,
      error: "This thread is already linked to this project",
    });
    renderTab();
    const colours = await choose("January");
    await userEvent.click(colours.getByRole("checkbox", { name: /321/ }));
    await userEvent.click((await find("415")).getByRole("option", { name: /Pearl Gray/ }));

    expect(await colours.findByRole("alert")).toHaveTextContent(
      "This thread is already linked to this project",
    );
    expect(ticked(colours)).toEqual(["310Black", "321Red", "3808Teal"]);
    // Another tab may have added it: the fresh list then has it to tick
    expect(refresh).toHaveBeenCalled();
  });

  it("drops an old refusal once the box has saved, and before a new colour is made", async () => {
    vi.mocked(getSupplyBrands).mockResolvedValue([]);
    vi.mocked(addThreadToProject).mockResolvedValue({ success: false, error: "No luck." });
    renderTab();
    const refuse = async () => {
      await userEvent.click((await find("415")).getByRole("option", { name: /Pearl Gray/ }));
      expect(await screen.findByRole("alert")).toHaveTextContent("No luck.");
      await settled(await box(), "Done");
    };
    await choose("January");
    await refuse();
    await done();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await press("January", "Choose");
    expect((await box()).queryByRole("alert")).not.toBeInTheDocument();

    await refuse();
    await userEvent.click((await find("9999")).getByRole("button", { name: 'Create "9999"' }));
    await screen.findByRole("dialog", { name: "Create Thread" });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("offers no new colour when the search itself failed", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 500 })),
    );
    renderTab();
    const colours = await choose("January");
    await userEvent.type(search(), "310");

    expect(await colours.findByRole("alert")).toHaveTextContent("Search failed. Try again.");
    expect(colours.queryByRole("button", { name: /^Create/ })).not.toBeInTheDocument();
  });

  it("holds Done and Cancel until the add has answered", async () => {
    let answer!: (result: never) => void;
    vi.mocked(addThreadToProject).mockReturnValue(new Promise((resolve) => (answer = resolve)));
    renderTab();
    const colours = await choose("January");
    await userEvent.click((await find("415")).getByRole("option", { name: /Pearl Gray/ }));

    expect(colours.getByRole("button", { name: "Done" })).toBeDisabled();
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await act(async () => answer(added("gray")));
    await settled(colours, "Done");
  });

  it("opens on a project with no colours, and keeps the tick as the first one arrives", async () => {
    vi.mocked(addThreadToProject).mockResolvedValue(added("gray"));
    const { refreshedWith } = renderTab([MARCH], []);
    const colours = await choose("March");
    expect(colours.queryByRole("button", { name: "All colours" })).not.toBeInTheDocument();
    await userEvent.click((await find("415")).getByRole("option", { name: /Pearl Gray/ }));
    await says(colours, "415 Pearl Gray is on the project's Supplies list now");

    refreshedWith(GRAY);
    expect(ticked(colours)).toEqual(["415Pearl Gray"]);
    expect(colours.getByText("1 of 1 ticked")).toBeInTheDocument();
  });

  it("in Edit, adds it at once and leaves its tick for Save", async () => {
    vi.mocked(addThreadToProject).mockResolvedValue(added("gray"));
    const { refreshedWith } = renderTab([MARCH], []);
    await userEvent.click(row("March"));
    await press("March", "Edit");
    await press("March", "Choose");
    await userEvent.click((await find("415")).getByRole("option", { name: /Pearl Gray/ }));
    await says(await box(), "415 Pearl Gray is on the project's Supplies list now");
    refreshedWith(GRAY);
    await done();

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(await panelOf("March").findByText("1 of the project's 1")).toBeInTheDocument();
    expect(updatePart).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(updatePart).toHaveBeenCalledWith("proj-1", "p3", {
        name: "March",
        ...NO_SIZE,
        colourIds: ["gray"],
      }),
    );
  });

  describe("one she has nowhere yet", () => {
    async function create(name: string) {
      await choose("March");
      await userEvent.click((await find("9999")).getByRole("button", { name: 'Create "9999"' }));
      const form = within(await screen.findByRole("dialog", { name: "Create Thread" }));
      await userEvent.type(form.getByLabelText("Color Name"), name);
      await userEvent.selectOptions(form.getByLabelText("Color Family"), "GRAY");
      await userEvent.click(form.getByRole("button", { name: "Create & Add" }));
      return form;
    }

    beforeEach(() => vi.mocked(getSupplyBrands).mockResolvedValue([]));

    it("is made, joins the project's list and is ticked", async () => {
      vi.mocked(createAndAddThread).mockResolvedValue({
        success: true,
        record: {
          thread: {
            id: "t-new",
            colorCode: "9999",
            colorName: "Mist",
            hexColor: null,
            brandId: "custom",
            brand: { name: "Custom (Thread)" },
            line: { name: "" },
          },
          link: { id: "mist" },
        },
      } as never);
      renderTab();
      await create("Mist");

      await waitFor(() =>
        expect(screen.getByRole("status")).toHaveTextContent("9999 Mist is on the project's"),
      );
      // It is on the project as it is made: a second save could only fail and leave it unticked
      expect(addThreadToProject).not.toHaveBeenCalled();
      expect(updateProjectSupplyQuantity).not.toHaveBeenCalled();
      await waitFor(() =>
        expect(screen.queryByRole("dialog", { name: "Create Thread" })).not.toBeInTheDocument(),
      );
      await done();
      expect(changePartColours).toHaveBeenCalledWith("proj-1", "p3", { colourIds: ["mist"] });
    });

    it("keeps what she typed when it is refused", async () => {
      vi.mocked(createAndAddThread).mockResolvedValue({
        success: false,
        error: "You already have a thread numbered 9999",
      });
      renderTab();
      const form = await create("Mist");

      expect(await form.findByRole("alert")).toHaveTextContent("You already have a thread");
      expect(form.getByLabelText("Color Name")).toHaveValue("Mist");
    });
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
    expect(await panelOf("March").findByText("1 of the project's 3")).toBeInTheDocument();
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
