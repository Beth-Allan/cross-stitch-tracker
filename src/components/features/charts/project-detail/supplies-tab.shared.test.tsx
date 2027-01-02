import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createMockProjectBead,
  createMockProjectThread,
  createMockBead,
  createMockSupplyBrand,
  createMockThread,
  createMockThreadLine,
  NO_PARTS,
} from "@/__tests__/mocks";
import { render, screen, userEvent, waitFor, within } from "@/__tests__/test-utils";
import type { SharedProjects, SharedSupplyRow } from "@/types/shared-projects";
import type { ProjectDetailProps } from "./types";

const saveSharedHave = vi.fn();
const saveSharedNeed = vi.fn();
const backToWorkedOut = vi.fn();
const chooseSharedSupplies = vi.fn();
vi.mock("@/lib/actions/shared-supply-actions", () => ({
  saveSharedHave: (...args: unknown[]) => saveSharedHave(...args),
  saveSharedNeed: (...args: unknown[]) => saveSharedNeed(...args),
  backToWorkedOut: (...args: unknown[]) => backToWorkedOut(...args),
  chooseSharedSupplies: (...args: unknown[]) => chooseSharedSupplies(...args),
}));
const updateProjectSupplyQuantity = vi.fn();
vi.mock("@/lib/actions/supply-actions", () => ({
  updateProjectSupplyQuantity: (...args: unknown[]) => updateProjectSupplyQuantity(...args),
}));
vi.mock("@/lib/actions/chart-actions", () => ({}));
vi.mock("@/lib/actions/pattern-dive-actions", () => ({}));
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
const toastError = vi.fn();
const toastInfo = vi.fn();
vi.mock("sonner", () => ({
  toast: {
    error: (...args: unknown[]) => toastError(...args),
    info: (...args: unknown[]) => toastInfo(...args),
  },
}));

const { SuppliesTab } = await import("./supplies-tab");

const PROJECT: NonNullable<ProjectDetailProps["chart"]["project"]> = {
  ...NO_PARTS,
  id: "p1",
  userId: "user-1",
  status: "KITTING",
  startDate: null,
  finishDate: null,
  ffoDate: null,
  startingStitches: 0,
  stitchesCompleted: 0,
  strandCount: 2,
  overCount: 1,
  wastePercent: 20,
  plannedFabricCount: null,
  storageLocation: null,
  stitchingApp: null,
  fabric: null,
};

const brand = createMockSupplyBrand({ name: "DMC" });

const black = (own: Parameters<typeof createMockProjectThread>[0] = {}) => ({
  ...createMockProjectThread({
    id: "line-1",
    threadId: "t1",
    stitchCount: 500,
    quantityRequired: 1,
    quantityAcquired: 0,
    ...own,
  }),
  thread: {
    ...createMockThread({ id: "t1", colorCode: "310", colorName: "Black" }),
    brand,
    line: createMockThreadLine(),
  },
});

const BEAD_LINE = {
  ...createMockProjectBead({
    id: "line-2",
    beadId: "b1",
    quantityRequired: 1,
    quantityAcquired: 0,
  }),
  bead: { ...createMockBead({ id: "b1", productCode: "00123", colorName: "Cream" }), brand },
};

const shared = (over: Partial<SharedSupplyRow> = {}): SharedSupplyRow => ({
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
  have: 2,
  soFar: [],
  removing: { from: [], need: false, stitches: false, parts: false },
  ...over,
});

const TRIO = {
  id: "g1",
  name: "Day of the Dead Trio",
  projects: [
    { id: "p1", name: "Sugar Skull" },
    { id: "p2", name: "Marigolds" },
    { id: "p3", name: "Guitar" },
  ],
} as SharedProjects;

const only = (count: number): SharedProjects => ({
  ...TRIO,
  projects: TRIO.projects.slice(0, count),
});

function tab({
  line = black() as ReturnType<typeof black> | null,
  beads = [] as (typeof BEAD_LINE)[],
  sharedWith = TRIO as SharedProjects | null,
  sharedSupplies = [shared()],
} = {}) {
  render(
    <SuppliesTab
      project={PROJECT}
      supplies={{ threads: line ? [line] : [], beads, specialty: [] }}
      sharedWith={sharedWith}
      sharedSupplies={sharedSupplies}
    />,
  );
}

const box = (name: string) => screen.getByRole("button", { name });

async function type(name: string, value: string) {
  await userEvent.click(box(name));
  await userEvent.clear(screen.getByRole("spinbutton", { name }));
  await userEvent.type(screen.getByRole("spinbutton", { name }), `${value}{Enter}`);
}

beforeEach(() => {
  vi.clearAllMocks();
  saveSharedNeed.mockResolvedValue({ success: true });
  backToWorkedOut.mockResolvedValue({ success: true });
  chooseSharedSupplies.mockResolvedValue({ success: true });
  updateProjectSupplyQuantity.mockResolvedValue({ success: true });
});

describe("a shared project's Supplies tab", () => {
  it("shows the shared need and have, in the ring and the total too, and its own stitches", () => {
    tab();

    expect(box("Stitches for 310")).toHaveTextContent("500");
    expect(box("Need for 310")).toHaveTextContent("3");
    expect(box("Have for 310")).toHaveTextContent("2");
    expect(screen.getByTitle("2 of 3")).toBeInTheDocument();
    expect(screen.getByLabelText("Added up from the projects")).toBeInTheDocument();
    expect(screen.getByText("Total: 3 skeins needed")).toBeInTheDocument();
  });

  it("marks the two shared columns, and says once who shares them", () => {
    tab();

    const marked = screen
      .getAllByRole("columnheader")
      .filter((heading) => within(heading).queryByLabelText("Shared"));
    expect(marked.map((heading) => heading.textContent)).toEqual(["Need", "Have"]);
    expect(
      screen.getByText(
        "Need and Have are shared with Marigolds and Guitar. A number typed here changes for all 3. Stitches are this project's own.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open Day of the Dead Trio" })).toHaveAttribute(
      "href",
      "/charts/shared/g1",
    );
  });

  it("says both with two projects", () => {
    tab({ sharedWith: only(2) });
    expect(screen.getByText(/shared with Marigolds\. .* changes for both\./)).toBeInTheDocument();
  });

  it("names nobody when it is the only one", () => {
    tab({ sharedWith: only(1) });
    expect(
      screen.getByText(
        "No other project shares these supplies yet. Stitches are this project's own.",
      ),
    ).toBeInTheDocument();
  });

  it("saves a have for them all, and says so when it is held", async () => {
    saveSharedHave.mockResolvedValue({ success: true, have: 3 });
    tab();

    await type("Have for 310", "9");

    expect(saveSharedHave).toHaveBeenCalledWith("g1", {
      kind: "thread",
      supplyId: "t1",
      projectId: "p1",
      have: 9,
    });
    await waitFor(() => expect(box("Have for 310")).toHaveTextContent("3"));
    expect(toastInfo).toHaveBeenCalled();
    expect(refresh).toHaveBeenCalled();
    expect(updateProjectSupplyQuantity).not.toHaveBeenCalled();
  });

  it("puts back what was there when a have is refused, with why", async () => {
    saveSharedHave.mockResolvedValue({ success: false, error: "That is no longer on the list." });
    tab();

    await type("Have for 310", "3");

    await waitFor(() => expect(box("Have for 310")).toHaveTextContent("2"));
    expect(toastError).toHaveBeenCalledWith("That is no longer on the list.");
    expect(refresh).not.toHaveBeenCalled();
  });

  it("saves a need for them all, against the figure on the screen", async () => {
    tab();

    await type("Need for 310", "5");

    expect(saveSharedNeed).toHaveBeenCalledWith("g1", {
      kind: "thread",
      supplyId: "t1",
      projectId: "p1",
      need: 5,
      against: 3,
    });
    expect(updateProjectSupplyQuantity).not.toHaveBeenCalled();
  });

  it("shows the need that counts when more is worked out by the time hers is saved", async () => {
    saveSharedNeed.mockResolvedValue({ success: true, need: 6 });
    tab();

    await type("Need for 310", "4");

    await waitFor(() => expect(box("Need for 310")).toHaveTextContent("6"));
  });

  it("does the same for beads", async () => {
    saveSharedHave.mockResolvedValue({ success: true, have: 1 });
    tab({
      beads: [BEAD_LINE],
      sharedSupplies: [shared(), shared({ kind: "bead", supplyId: "b1", code: "00123", need: 4 })],
    });

    expect(box("Need for 00123")).toHaveTextContent("4");
    await type("Have for 00123", "1");
    expect(saveSharedHave).toHaveBeenCalledWith("g1", {
      kind: "bead",
      supplyId: "b1",
      projectId: "p1",
      have: 1,
    });
  });

  it("saves a stitch count on the project's own line, with the project's own need", async () => {
    tab();

    // 900 x 2 x 1.2 / (14 x 273) is 0.57 of a skein
    await type("Stitches for 310", "900");

    expect(updateProjectSupplyQuantity).toHaveBeenCalledWith("line-1", "thread", {
      stitchCount: 900,
      quantityRequired: 1,
    });
  });

  it("goes back to the worked-out need from one she typed for them all", async () => {
    tab({ sharedSupplies: [shared({ typed: 5, need: 5 })] });

    expect(screen.queryByLabelText("Added up from the projects")).not.toBeInTheDocument();
    await userEvent.click(box("Back to calculated for 310"));

    expect(backToWorkedOut).toHaveBeenCalledWith("g1", {
      kind: "thread",
      supplyId: "t1",
      projectId: "p1",
    });
    await waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  it("still hands back a need she typed on the project itself, which the shared one counts", async () => {
    tab({ line: black({ isNeedOverridden: true, quantityRequired: 2 }) });

    await userEvent.hover(box("Back to calculated for 310"));
    expect(
      await screen.findByText("Back to calculated: 1 sk for this project"),
    ).toBeInTheDocument();
    await userEvent.click(box("Back to calculated for 310"));

    await waitFor(() =>
      expect(updateProjectSupplyQuantity).toHaveBeenCalledWith("line-1", "thread", {
        quantityRequired: 1,
        isNeedOverridden: false,
      }),
    );
    expect(backToWorkedOut).not.toHaveBeenCalled();
  });

  it("asks her to choose once the worked-out need has risen", async () => {
    tab({
      sharedSupplies: [shared({ typed: 2, need: 3, mustChoose: true, joinedSince: ["Guitar"] })],
    });

    expect(
      screen.getByText(
        "Your number is 2. The app now works out 3, since Guitar joined. It is counting 3 until you choose.",
      ),
    ).toBeInTheDocument();
    await userEvent.click(box("Keep my 2"));
    expect(saveSharedNeed).toHaveBeenCalledWith("g1", {
      kind: "thread",
      supplyId: "t1",
      projectId: "p1",
      need: 2,
      against: 3,
    });
    await waitFor(() => expect(box("Use 3")).toBeEnabled());
    await userEvent.click(box("Use 3"));
    expect(backToWorkedOut).toHaveBeenCalledWith("g1", {
      kind: "thread",
      supplyId: "t1",
      projectId: "p1",
    });
  });

  it("says why a shared need may still grow, and leaves an unknown one out of the total", () => {
    tab({
      beads: [BEAD_LINE],
      sharedSupplies: [
        shared({ workedOut: null, need: null }),
        shared({
          kind: "bead",
          supplyId: "b1",
          code: "00123",
          need: 2,
          soFar: ["Guitar: 1 of 3 parts"],
        }),
      ],
    });

    expect(screen.getByTitle("2 of Unknown")).toBeInTheDocument();
    expect(screen.getByText("Guitar: 1 of 3 parts")).toBeInTheDocument();
    expect(screen.getByTitle("2 of 2 so far")).toBeInTheDocument();
    expect(
      screen.getByText("Total: 2 items needed so far, plus 1 colour unknown"),
    ).toBeInTheDocument();
  });
});

describe("which shared colours the project uses", () => {
  /** On the shared list, and with no line of this project's */
  const TANGERINE = shared({
    supplyId: "t2",
    code: "740",
    name: "Tangerine",
    usedBy: "Marigolds · Guitar",
    removing: { from: ["Marigolds", "Guitar"], need: false, stitches: false, parts: false },
  });
  const CREAM = shared({
    kind: "bead",
    supplyId: "b1",
    code: "00123",
    name: "Cream",
    need: 0,
    usedBy: "Not in any project",
    isUsed: false,
  });
  const BLACK_UNTICKED = black({ notInUse: true });
  const tick = (name: string) =>
    screen.getByRole("checkbox", { name: `${name} is in Sugar Skull` });
  /** Each heading in the table's body with its count, as it reads */
  const headings = () =>
    screen
      .getAllByRole("row")
      .map((row) => row.textContent ?? "")
      .filter((text) => /^(Thread|Beads|Specialty|Not in Sugar Skull)\d/.test(text));
  const choice = (isUsed: boolean, ...supplies: { kind: string; supplyId: string }[]) => [
    "g1",
    { projectId: "p1", supplies, isUsed },
  ];

  it("ticks the ones it uses, and lists the rest below with who uses each", () => {
    tab({ sharedSupplies: [shared(), TANGERINE, CREAM] });

    expect(headings()).toEqual(["Thread1Deselect all Thread", "Not in Sugar Skull2Select all"]);
    expect(tick("310 Black")).toBeChecked();
    expect(tick("740 Tangerine")).not.toBeChecked();
    expect(screen.getByText("Used by Marigolds and Guitar")).toBeInTheDocument();
    expect(screen.getByText("No project uses it")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Need for 740" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Remove/ })).not.toBeInTheDocument();
    expect(screen.getByText("1 of 3 shared supplies")).toBeInTheDocument();
    expect(screen.getByText("Total: 3 skeins needed")).toBeInTheDocument();
    expect(
      screen.getByText(
        "A tick means Sugar Skull uses the colour. A colour without one stays on the shared list for the others.",
      ),
    ).toBeInTheDocument();
  });

  it("ticks nothing for a project that has just joined, and says what to do", () => {
    tab({ line: null, sharedSupplies: [shared(), TANGERINE] });

    expect(headings()).toEqual(["Thread0", "Not in Sugar Skull2Select all"]);
    expect(screen.getByText("0 of 2 shared colours")).toBeInTheDocument();
    expect(screen.getByText("Total: 0 skeins needed")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Every colour on the shared list is below, not ticked yet. Tick the ones Sugar Skull uses.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("No supplies added yet")).not.toBeInTheDocument();
  });

  it("says nothing of ticks while the shared list is empty", () => {
    tab({ line: null, sharedSupplies: [] });

    expect(screen.getByText("No supplies added yet")).toBeInTheDocument();
    expect(screen.queryByText(/[Tt]ick/)).not.toBeInTheDocument();
  });

  it("names no others where the project shares alone", () => {
    tab({ sharedWith: only(1) });
    expect(
      screen.getByText(
        "A tick means Sugar Skull uses the colour. A colour without one stays on the shared list.",
      ),
    ).toBeInTheDocument();
  });

  it("lists an unticked line of its own with the rest, out of its figures", () => {
    tab({ line: BLACK_UNTICKED, sharedSupplies: [shared(), TANGERINE] });

    expect(headings()).toEqual(["Thread0", "Not in Sugar Skull2Select all"]);
    expect(tick("310 Black")).not.toBeChecked();
    expect(screen.queryByRole("button", { name: "Stitches for 310" })).not.toBeInTheDocument();
  });

  it("ticks one, and unticks one", async () => {
    tab({ sharedSupplies: [shared(), TANGERINE] });

    await userEvent.click(tick("740 Tangerine"));
    expect(chooseSharedSupplies).toHaveBeenLastCalledWith(
      ...choice(true, { kind: "thread", supplyId: "t2" }),
    );
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));

    await userEvent.click(tick("310 Black"));
    expect(chooseSharedSupplies).toHaveBeenLastCalledWith(
      ...choice(false, { kind: "thread", supplyId: "t1" }),
    );
    expect(updateProjectSupplyQuantity).not.toHaveBeenCalled();
  });

  it("shows a tick at once, and takes it back with why when it is refused", async () => {
    let refuse: (answer: unknown) => void = () => {};
    chooseSharedSupplies.mockReturnValue(new Promise((resolve) => (refuse = resolve)));
    tab({ sharedSupplies: [shared(), TANGERINE] });

    await userEvent.click(tick("740 Tangerine"));
    expect(tick("740 Tangerine")).toBeChecked();

    refuse({ success: false, error: "That is no longer on the shared list. Reload the page." });
    await waitFor(() => expect(tick("740 Tangerine")).not.toBeChecked());
    expect(toastError).toHaveBeenCalledWith(
      "That is no longer on the shared list. Reload the page.",
    );
    expect(refresh).not.toHaveBeenCalled();
  });

  it.each([
    ["740 Tangerine", "t2", true],
    ["310 Black", "t1", false],
  ])("takes back a tap on %s made again before it has saved", async (name, supplyId, first) => {
    let save: (answer: unknown) => void = () => {};
    chooseSharedSupplies.mockReturnValueOnce(new Promise((resolve) => (save = resolve)));
    tab({ sharedSupplies: [shared(), TANGERINE] });

    await userEvent.click(tick(name));
    await userEvent.click(tick(name));
    save({ success: true });

    await waitFor(() =>
      expect(chooseSharedSupplies.mock.calls).toEqual([
        choice(first, { kind: "thread", supplyId }),
        choice(!first, { kind: "thread", supplyId }),
      ]),
    );
  });

  it("says so when a tick cannot reach the server", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    chooseSharedSupplies.mockRejectedValue(new Error("offline"));
    tab({ sharedSupplies: [shared(), TANGERINE] });

    await userEvent.click(tick("740 Tangerine"));

    await waitFor(() => expect(toastError).toHaveBeenCalledWith("Couldn't save that. Try again."));
    expect(tick("740 Tangerine")).not.toBeChecked();
  });

  it("offers a colour on the shared list as one added already, ticked or not", async () => {
    const found = { id: "t2", type: "THREAD", code: "740", name: "Tangerine", brandName: "DMC" };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json([{ ...found, lineName: null, brandId: "dmc", hexColor: null, line: null }]),
      ),
    );
    tab({ sharedSupplies: [shared(), TANGERINE] });

    await userEvent.type(screen.getByPlaceholderText("Search by code or name..."), "740");

    expect(await screen.findByRole("option", { name: /740/ })).toHaveTextContent(/Added$/);
    vi.unstubAllGlobals();
  });

  it("selects all that are left in one write, whatever kind each is", async () => {
    tab({ sharedSupplies: [shared(), TANGERINE, CREAM] });

    await userEvent.click(box("Select all"));

    expect(chooseSharedSupplies.mock.calls).toEqual([
      choice(true, { kind: "thread", supplyId: "t2" }, { kind: "bead", supplyId: "b1" }),
    ]);
  });

  it("deselects all under a heading in one write", async () => {
    tab({ beads: [BEAD_LINE], sharedSupplies: [shared(), CREAM] });

    await userEvent.click(box("Deselect all Thread"));
    expect(chooseSharedSupplies.mock.calls).toEqual([
      choice(false, { kind: "thread", supplyId: "t1" }),
    ]);

    await userEvent.click(box("Deselect all Beads"));
    expect(chooseSharedSupplies).toHaveBeenLastCalledWith(
      ...choice(false, { kind: "bead", supplyId: "b1" }),
    );
  });
});

describe("a project that shares with nothing", () => {
  it("shows its own figures with no word of sharing", () => {
    tab({ sharedWith: null, sharedSupplies: [] });

    expect(box("Need for 310")).toHaveTextContent("1");
    expect(box("Have for 310")).toHaveTextContent("0");
    expect(screen.getByLabelText("Auto-calculated from the stitch count")).toBeInTheDocument();
    expect(screen.queryByLabelText("Shared")).not.toBeInTheDocument();
    expect(screen.queryByText(/are shared with/)).not.toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(box("Remove 310")).toBeInTheDocument();
    expect(screen.getByText("1 colour added")).toBeInTheDocument();
  });
});
