import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, userEvent, waitFor, within } from "@/__tests__/test-utils";
import type { SharedSupplyRow } from "@/types/shared-projects";

const saveSharedHave = vi.fn();
const saveSharedNeed = vi.fn();
const backToWorkedOut = vi.fn();
vi.mock("@/lib/actions/shared-supply-actions", () => ({
  saveSharedHave: (...args: unknown[]) => saveSharedHave(...args),
  saveSharedNeed: (...args: unknown[]) => saveSharedNeed(...args),
  backToWorkedOut: (...args: unknown[]) => backToWorkedOut(...args),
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
const THREAD = { kind: "thread", supplyId: "t1" };
const SPARKLE = "Added up from the projects";

const table = (...supplies: SharedSupplyRow[]) =>
  render(<SharedSupplyTable sharedProjectsId="g1" supplies={supplies} />);

async function type(name: string, value: string) {
  await userEvent.click(screen.getByRole("button", { name }));
  await userEvent.clear(screen.getByRole("spinbutton", { name }));
  await userEvent.type(screen.getByRole("spinbutton", { name }), `${value}{Enter}`);
}

beforeEach(() => vi.clearAllMocks());

describe("the shared supply table", () => {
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
      <SharedSupplyTable sharedProjectsId="g1" supplies={[{ ...BLACK, typed: 5, need: 5 }]} />,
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
