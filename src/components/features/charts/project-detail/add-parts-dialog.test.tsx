import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, userEvent } from "@/__tests__/test-utils";
import { addParts } from "@/lib/actions/part-actions";
import { AddPartsDialog } from "./add-parts-dialog";

vi.mock("@/lib/actions/part-actions", () => ({ addParts: vi.fn() }));

function renderDialog(partsExpected: number | null = null) {
  const onOpenChange = vi.fn();
  const onAdded = vi.fn();
  render(
    <AddPartsDialog
      open
      onOpenChange={onOpenChange}
      projectId="proj-1"
      partsExpected={partsExpected}
      onAdded={onAdded}
    />,
  );
  return { onOpenChange, onAdded };
}

const nameOf = (n: number) => screen.getByLabelText(`Name of part ${n}`);

async function setHowMany(count: string) {
  const box = screen.getByLabelText("How many");
  await userEvent.clear(box);
  await userEvent.type(box, count);
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("AddPartsDialog", () => {
  it("adds twelve months in one go", async () => {
    vi.mocked(addParts).mockResolvedValue({ success: true });
    const { onAdded, onOpenChange } = renderDialog();

    await setHowMany("12");
    await userEvent.click(screen.getByRole("button", { name: "Months" }));
    await userEvent.click(screen.getByRole("button", { name: "Add 12 parts" }));

    const [projectId, { names }] = vi.mocked(addParts).mock.calls[0];
    expect(projectId).toBe("proj-1");
    expect(names).toHaveLength(12);
    expect([names[0], names[11]]).toEqual(["January", "December"]);
    expect(onAdded).toHaveBeenCalledWith(12);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it.each([
    { expected: null, startsAt: 12 },
    { expected: 7, startsAt: 7 },
    { expected: 150, startsAt: 100 },
  ])("starts at $startsAt with $expected expected", ({ expected, startsAt }) => {
    renderDialog(expected);

    expect(screen.getByLabelText("How many")).toHaveValue(startsAt);
    expect(screen.getByRole("button", { name: `Add ${startsAt} parts` })).toBeEnabled();
  });

  it("starts the months where she says, and numbers parts instead", async () => {
    renderDialog();
    await setHowMany("3");

    await userEvent.selectOptions(screen.getByLabelText("Starting with"), "November");
    expect([1, 2, 3].map((n) => (nameOf(n) as HTMLInputElement).value)).toEqual([
      "November",
      "December",
      "January",
    ]);

    await userEvent.click(screen.getByRole("button", { name: "Part 1, 2, 3" }));
    expect(nameOf(3)).toHaveValue("Part 3");
    expect(screen.queryByLabelText("Starting with")).not.toBeInTheDocument();
  });

  it("keeps a name she typed when the number or the pattern changes", async () => {
    renderDialog();
    await setHowMany("2");
    await userEvent.clear(nameOf(2));
    await userEvent.type(nameOf(2), "Border");

    await setHowMany("3");
    await userEvent.click(screen.getByRole("button", { name: "Part 1, 2, 3" }));

    expect(nameOf(1)).toHaveValue("Part 1");
    expect(nameOf(2)).toHaveValue("Border");
  });

  it("keeps her typing and stays open when the save fails", async () => {
    vi.mocked(addParts).mockResolvedValue({ success: false, error: "Every part needs a name" });
    const { onAdded, onOpenChange } = renderDialog();

    await setHowMany("2");
    await userEvent.click(screen.getByRole("button", { name: "My own" }));
    await userEvent.type(nameOf(1), "Rose");
    await userEvent.click(screen.getByRole("button", { name: "Add 2 parts" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Every part needs a name");
    expect(nameOf(1)).toHaveValue("Rose");
    expect(onAdded).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("stays open while the save is on its way, so a refusal still finds her names", async () => {
    let answer!: (result: { success: false; error: string }) => void;
    vi.mocked(addParts).mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const { onOpenChange } = renderDialog();

    await setHowMany("1");
    await userEvent.clear(nameOf(1));
    await userEvent.type(nameOf(1), "Rose");
    await userEvent.click(screen.getByRole("button", { name: "Add 1 part" }));
    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onOpenChange).not.toHaveBeenCalled();

    answer({ success: false, error: "Failed to add parts" });
    expect(await screen.findByRole("alert")).toHaveTextContent("Failed to add parts");
    expect(nameOf(1)).toHaveValue("Rose");
  });

  it.each(["", "0", "101"])("cannot add '%s' parts", async (count) => {
    renderDialog();
    const box = screen.getByLabelText("How many");
    await userEvent.clear(box);
    if (count) await userEvent.type(box, count);

    expect(screen.getByRole("button", { name: /^Add/ })).toBeDisabled();
    expect(screen.queryByText("You can add up to 100 parts at a time") !== null).toBe(
      count === "101",
    );
  });
});
