import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, userEvent, waitFor, within } from "@/__tests__/test-utils";
import type { SupplySearchResult } from "@/components/features/supply-table";
import type { SharedSupplyRow } from "@/types/shared-projects";

const saveSharedHave = vi.fn();
const saveSharedNeed = vi.fn();
const backToWorkedOut = vi.fn();
const addSharedSupply = vi.fn();
const removeSharedSupply = vi.fn();
const createThread = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("@/lib/actions/supply-actions", () => ({
  createThread: (...args: unknown[]) => createThread(...args),
  createBead: vi.fn(),
  createSpecialtyItem: vi.fn(),
  getSupplyBrands: vi.fn().mockResolvedValue([]),
}));
vi.mock("@/lib/actions/shared-supply-actions", () => ({
  saveSharedHave: (...args: unknown[]) => saveSharedHave(...args),
  saveSharedNeed: (...args: unknown[]) => saveSharedNeed(...args),
  backToWorkedOut: (...args: unknown[]) => backToWorkedOut(...args),
  addSharedSupply: (...args: unknown[]) => addSharedSupply(...args),
  removeSharedSupply: (...args: unknown[]) => removeSharedSupply(...args),
}));
const toastError = vi.fn();
const toastInfo = vi.fn();
vi.mock("sonner", () => ({
  toast: {
    error: (...args: unknown[]) => toastError(...args),
    info: (...args: unknown[]) => toastInfo(...args),
  },
}));

const { SharedSupplyTable } = await import("./shared-supply-table");

const BLACK: SharedSupplyRow = {
  kind: "thread",
  supplyId: "t1",
  brand: "DMC",
  code: "310",
  name: "Black",
  hexColor: "#000000",
  usedBy: "All 3",
  isUsed: true,
  workedOut: 3,
  typed: null,
  need: 3,
  mustChoose: false,
  joinedSince: [],
  have: 1,
  soFar: [],
  removing: {
    from: ["Sugar Skull", "Marigolds", "Guitar"],
    need: false,
    stitches: false,
    parts: false,
  },
};
const CREAM: SharedSupplyRow = {
  ...BLACK,
  kind: "bead",
  supplyId: "b1",
  brand: "Mill Hill",
  code: "00123",
  name: "Cream",
  usedBy: "Sugar Skull · Guitar",
  workedOut: 2,
  need: 2,
};
const TRIO = { id: "g1", name: "Day of the Dead Trio" };
const THREAD = { kind: "thread", supplyId: "t1" };
const SPARKLE = "Added up from the projects";

const table = (...supplies: SharedSupplyRow[]) =>
  render(<SharedSupplyTable sharedProjects={TRIO} supplies={supplies} />);

async function type(name: string, value: string) {
  await userEvent.click(screen.getByRole("button", { name }));
  await userEvent.clear(screen.getByRole("spinbutton", { name }));
  await userEvent.type(screen.getByRole("spinbutton", { name }), `${value}{Enter}`);
}

const found = (type: SupplySearchResult["type"], id: string, code: string, name: string) => ({
  id,
  type,
  code,
  name,
  brandName: "DMC",
  lineName: null,
  brandId: "dmc",
  hexColor: "#ff8800",
  line: null,
});

beforeEach(() => {
  vi.clearAllMocks();
  const catalogue = [
    found("THREAD", "t1", "310", "Black"),
    found("THREAD", "t3", "3101", "Tangerine"),
    found("BEAD", "b2", "3102", "Pearl"),
  ];
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => catalogue }));
});

describe("the shared supply table", () => {
  it("shows the need that counts when more is worked out by the time hers is saved", async () => {
    saveSharedNeed.mockResolvedValue({ success: true, need: 6 });
    table(BLACK);

    await type("Need for 310", "4");

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Need for 310" })).toHaveTextContent("6"),
    );
  });

  it("lists each supply with who uses it, its need marked as worked out, and its have", () => {
    table(BLACK, CREAM);

    expect(screen.getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual([
      "Colour",
      "Need",
      "Have",
      "Status",
    ]);
    const black = screen.getByRole("row", { name: /310/ });
    expect(black).toHaveTextContent("DMC310BlackAll 3");
    expect(within(black).getByRole("button", { name: "Need for 310" })).toHaveTextContent("3");
    expect(within(black).getByRole("img", { name: SPARKLE })).toBeInTheDocument();
    expect(within(black).getByRole("button", { name: "Have for 310" })).toHaveTextContent("1");
    expect(within(black).getByTitle("1 of 3")).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /00123/ })).toHaveTextContent("Sugar Skull · Guitar");
    expect(screen.getByText("2 supplies")).toBeInTheDocument();
    expect(screen.getByText("Total: 5 items needed")).toBeInTheDocument();
  });

  it("totals the skeins of a list of thread alone, and says nothing of adding", () => {
    table(BLACK);

    expect(screen.getByText("1 colour")).toBeInTheDocument();
    expect(screen.getByText("Total: 3 skeins needed")).toBeInTheDocument();
    expect(screen.queryByText(/Enter add/)).not.toBeInTheDocument();
  });

  it("saves a have, and shows the figure it was held to with why", async () => {
    saveSharedHave.mockResolvedValue({ success: true, have: 1 });
    table(BLACK);

    await type("Have for 310", "9");

    expect(saveSharedHave).toHaveBeenCalledWith("g1", { ...THREAD, have: 9 });
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Have for 310" })).toHaveTextContent("1"),
    );
    expect(toastInfo).toHaveBeenCalledWith(
      "That is more than your shared projects need between them, so the extra wasn't saved.",
      expect.anything(),
    );
  });

  it("says why when a number is refused or the save fails, and puts the old one back", async () => {
    saveSharedHave.mockResolvedValueOnce({ success: false, error: "No longer on the list" });
    saveSharedNeed.mockRejectedValueOnce(new Error("offline"));
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    table(BLACK);

    await type("Have for 310", "2");
    await waitFor(() => expect(toastError).toHaveBeenCalledWith("No longer on the list"));
    expect(screen.getByRole("button", { name: "Have for 310" })).toHaveTextContent("1");

    await type("Need for 310", "8");
    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith("Couldn't update value. Try again."),
    );
    expect(screen.getByRole("button", { name: "Need for 310" })).toHaveTextContent("3");
  });

  it("saves a need of hers, shown with a way back in place of the mark", async () => {
    saveSharedNeed.mockResolvedValue({ success: true });
    backToWorkedOut.mockResolvedValue({ success: true });
    const { rerender } = table(BLACK);
    await type("Need for 310", "5");
    expect(saveSharedNeed).toHaveBeenCalledWith("g1", { ...THREAD, need: 5, against: 3 });

    rerender(
      <SharedSupplyTable sharedProjects={TRIO} supplies={[{ ...BLACK, typed: 5, need: 5 }]} />,
    );
    expect(screen.queryByRole("img", { name: SPARKLE })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Back to calculated for 310" }));
    expect(backToWorkedOut).toHaveBeenCalledWith("g1", THREAD);
  });

  it("offers no way back to a need nobody can work out", () => {
    table({ ...BLACK, workedOut: null, typed: 5, need: 5 });

    expect(screen.queryByRole("button", { name: /Back to calculated/ })).not.toBeInTheDocument();
  });

  it.each([
    [
      { typed: 2, workedOut: 3, need: 3, joinedSince: ["Guitar"] },
      "Your number is 2. The app now works out 3, since Guitar joined. It is counting 3 until you choose.",
    ],
    [
      { typed: 2, workedOut: 3, need: 3, joinedSince: ["Guitar", "Marigolds"] },
      "Your number is 2. The app now works out 3, since Guitar and Marigolds joined. It is counting 3 until you choose.",
    ],
    [
      { typed: 2, workedOut: 3, need: 3 },
      "Your number is 2. The app now works out 3. It is counting 3 until you choose.",
    ],
    [
      { typed: 5, workedOut: 4, need: 5 },
      "Your number is 5. The app now works out 4. It is counting your 5 until you choose.",
    ],
  ])("asks her to choose once the worked-out need has risen (%#)", async (figures, words) => {
    saveSharedNeed.mockResolvedValue({ success: true });
    backToWorkedOut.mockResolvedValue({ success: true });
    table({ ...BLACK, mustChoose: true, ...figures });

    expect(screen.getByText(words)).toBeVisible();
    expect(screen.queryByRole("button", { name: /Back to calculated/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: `Keep my ${figures.typed}` }));
    expect(saveSharedNeed).toHaveBeenCalledWith("g1", {
      ...THREAD,
      need: figures.typed,
      against: figures.workedOut,
    });
    await userEvent.click(screen.getByRole("button", { name: `Use ${figures.workedOut}` }));
    expect(backToWorkedOut).toHaveBeenCalledWith("g1", THREAD);
  });

  it("reads an unknown need as Unknown, and one that may grow as so far, with why", () => {
    table(
      { ...BLACK, workedOut: null, need: null },
      { ...BLACK, supplyId: "t2", code: "321", soFar: ["Guitar: 1 of 3 parts counted"] },
    );

    expect(screen.getByRole("button", { name: "Need for 310" })).toHaveTextContent("Unknown");
    const red = screen.getByRole("row", { name: /321/ });
    expect(red).toHaveTextContent("sk so far");
    expect(red).toHaveTextContent("Guitar: 1 of 3 parts counted");
    expect(
      screen.getByText("Total: 3 skeins needed so far, plus 1 colour unknown"),
    ).toBeInTheDocument();
  });

  it("needs nothing of a colour in no project, and still takes a have for it", async () => {
    saveSharedHave.mockResolvedValue({ success: true, have: 5 });
    table({ ...BLACK, usedBy: "Not in any project", isUsed: false, typed: 7, need: 0 });

    const black = screen.getByRole("row", { name: /310/ });
    expect(black).toHaveTextContent("Not in any project");
    expect(screen.queryByRole("button", { name: "Need for 310" })).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: SPARKLE })).not.toBeInTheDocument();
    await type("Have for 310", "5");
    expect(saveSharedHave).toHaveBeenCalledWith("g1", { ...THREAD, have: 5 });
  });
});

describe("adding to the shared list", () => {
  const searchBox = () => screen.getByRole("combobox");

  it("shows the search row before any colour, reading 0 colours", () => {
    table();

    expect(searchBox()).toHaveAttribute("placeholder", "Search by code or name...");
    for (const kind of ["Thread", "Beads", "Specialty"]) {
      expect(screen.getByRole("radio", { name: kind })).toBeInTheDocument();
    }
    expect(screen.getByRole("row", { name: /^Thread ?0$/ })).toBeInTheDocument();
    expect(screen.queryByRole("row", { name: /^Beads ?0$/ })).not.toBeInTheDocument();
    expect(screen.getByText("0 colours")).toBeInTheDocument();
    expect(screen.getByText("Total: 0 skeins needed")).toBeInTheDocument();
    expect(screen.getByText("A new colour counts for every project")).toBeInTheDocument();
  });

  it("adds the colour she picks for every project, and says so", async () => {
    addSharedSupply.mockResolvedValue({ success: true });
    const { rerender } = table(BLACK);

    await userEvent.type(searchBox(), "tang");
    await userEvent.click(await screen.findByRole("option", { name: /3101/ }));

    expect(addSharedSupply).toHaveBeenCalledWith("g1", { kind: "thread", supplyId: "t3" });
    expect(searchBox()).toHaveValue("");
    expect(searchBox()).toHaveFocus();
    const tangerine = { ...BLACK, supplyId: "t3", code: "3101", name: "Tangerine" };
    rerender(<SharedSupplyTable sharedProjects={TRIO} supplies={[BLACK, tangerine]} />);
    expect(await screen.findByText("3101 Tangerine is on the shared list.")).toBeVisible();

    rerender(<SharedSupplyTable sharedProjects={TRIO} supplies={[BLACK]} />);
    expect(screen.queryByText(/is on the shared list\.$/)).not.toBeInTheDocument();
  });

  it("adds a bead from its own search, by keyboard", async () => {
    addSharedSupply.mockResolvedValue({ success: true });
    table(BLACK);

    await userEvent.click(screen.getByRole("radio", { name: "Beads" }));
    await userEvent.type(searchBox(), "31");
    await screen.findByRole("option", { name: /3102/ });
    await userEvent.keyboard("{ArrowDown}{Enter}");

    expect(addSharedSupply).toHaveBeenCalledWith("g1", { kind: "bead", supplyId: "b2" });
  });

  it.each([
    ["ticked", BLACK],
    ["unticked everywhere", { ...BLACK, isUsed: false, usedBy: "Not in any project", need: 0 }],
  ])("reads one already on the list as added, %s, and cannot add it again", async (_, black) => {
    table(black);

    await userEvent.type(searchBox(), "black");
    const option = await screen.findByRole("option", { name: /310/ });

    expect(option).toHaveTextContent("Added");
    await userEvent.click(option);
    expect(addSharedSupply).not.toHaveBeenCalled();
  });

  it("says why when an add is refused or fails, and fetches the list as it is now", async () => {
    addSharedSupply.mockResolvedValueOnce({
      success: false,
      error: "That is on the shared list already.",
    });
    table(BLACK);
    await userEvent.type(searchBox(), "tang");
    await userEvent.click(await screen.findByRole("option", { name: /3101/ }));
    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith("That is on the shared list already."),
    );
    expect(refresh).toHaveBeenCalled();
    expect(screen.queryByText(/is on the shared list\.$/)).not.toBeInTheDocument();

    addSharedSupply.mockRejectedValueOnce(new Error("offline"));
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    await userEvent.type(searchBox(), "tang");
    await userEvent.click(await screen.findByRole("option", { name: /3101/ }));
    await waitFor(() => expect(toastError).toHaveBeenCalledWith("Couldn't add supply. Try again."));
  });

  it("makes a colour the search does not find, and adds it for every project", async () => {
    addSharedSupply.mockResolvedValue({ success: true });
    createThread.mockResolvedValue({
      success: true,
      thread: { id: "t9", colorCode: "X9", colorName: "Moss", hexColor: "#3a5f0b", line: {} },
    });
    table(BLACK);

    await userEvent.type(searchBox(), "X9");
    await userEvent.click(await screen.findByRole("button", { name: /Create "X9"/ }));
    const box = await screen.findByRole("dialog");
    expect(box).toHaveTextContent("add it to Day of the Dead Trio");
    await userEvent.type(within(box).getByLabelText(/Color Name/), "Moss");
    await userEvent.selectOptions(within(box).getByLabelText(/Color Family/), "GREEN");
    await userEvent.click(within(box).getByRole("button", { name: /Create|Add/ }));

    await waitFor(() =>
      expect(addSharedSupply).toHaveBeenCalledWith("g1", { kind: "thread", supplyId: "t9" }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("keeps the box open with the reason when a colour cannot be made", async () => {
    createThread.mockResolvedValue({ success: false, error: "DMC X9 is in your supplies already" });
    table(BLACK);

    await userEvent.type(searchBox(), "X9");
    await userEvent.click(await screen.findByRole("button", { name: /Create "X9"/ }));
    const box = await screen.findByRole("dialog");
    await userEvent.type(within(box).getByLabelText(/Color Name/), "Moss");
    await userEvent.selectOptions(within(box).getByLabelText(/Color Family/), "GREEN");
    await userEvent.click(within(box).getByRole("button", { name: /Create|Add/ }));

    expect(await within(box).findByText("DMC X9 is in your supplies already")).toBeVisible();
    expect(addSharedSupply).not.toHaveBeenCalled();
  });
});

describe("removing from the shared list", () => {
  const ask = async () => {
    await userEvent.click(screen.getByRole("button", { name: "Remove 310" }));
    return screen.findByRole("dialog", { name: "Remove DMC 310 Black from Day of the Dead Trio?" });
  };

  it.each([
    [
      { have: 1, removing: { from: ["Marigolds"], need: false, stitches: false, parts: false } },
      "It comes off Marigolds, and the 1 skein you have is no longer recorded.",
    ],
    [{ have: 0 }, "It comes off Sugar Skull, Marigolds and Guitar."],
    [
      {
        have: 3,
        isUsed: false,
        removing: { from: [], need: false, stitches: false, parts: false },
      },
      "No project uses it, and the 3 skeins you have are no longer recorded.",
    ],
    [
      {
        have: 0,
        removing: { from: ["Marigolds"], need: true, stitches: true, parts: true },
      },
      "It comes off Marigolds. The need you typed, the stitches you typed and its ticks on parts go too.",
    ],
    [
      { have: 0, removing: { from: ["Guitar"], need: true, stitches: false, parts: false } },
      "It comes off Guitar. The need you typed goes too.",
    ],
  ])("asks first, and says what goes (%#)", async (figures, words) => {
    table({ ...BLACK, ...figures });

    const box = await ask();

    expect(within(box).getByText(words)).toBeVisible();
    expect(removeSharedSupply).not.toHaveBeenCalled();
  });

  it("follows a figure saved while the question is open, and keeps its words once removed", async () => {
    const { rerender } = table(BLACK);
    const box = await ask();
    expect(box).toHaveTextContent("the 1 skein you have is");

    rerender(<SharedSupplyTable sharedProjects={TRIO} supplies={[{ ...BLACK, have: 3 }]} />);
    expect(box).toHaveTextContent("the 3 skeins you have are");

    rerender(<SharedSupplyTable sharedProjects={TRIO} supplies={[]} />);
    expect(box).toHaveTextContent("Remove DMC 310 Black");
  });

  it("counts a bead she has in packs", async () => {
    table({ ...CREAM, have: 2 });
    await userEvent.click(screen.getByRole("button", { name: "Remove 00123" }));
    expect(await screen.findByRole("dialog")).toHaveTextContent(
      "the 2 packs you have are no longer recorded",
    );
  });

  it("removes nothing on Cancel, and the colour on Remove", async () => {
    removeSharedSupply.mockResolvedValue({ success: true });
    table(BLACK);

    await userEvent.click(within(await ask()).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(removeSharedSupply).not.toHaveBeenCalled();

    await userEvent.click(within(await ask()).getByRole("button", { name: "Remove" }));
    expect(removeSharedSupply).toHaveBeenCalledWith("g1", THREAD);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("stays open with the reason when it is refused", async () => {
    removeSharedSupply.mockResolvedValue({ success: false, error: "No longer on the list" });
    table(BLACK);

    const box = await ask();
    await userEvent.click(within(box).getByRole("button", { name: "Remove" }));

    expect(await within(box).findByRole("alert")).toHaveTextContent("No longer on the list");
  });
});
