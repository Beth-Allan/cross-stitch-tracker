import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, userEvent, within } from "@/__tests__/test-utils";
import type { StoppingSharing, TakingOut } from "@/types/shared-projects";

const getTakingOut = vi.fn();
const takeOutOfSharedProjects = vi.fn();
const getStoppingSharing = vi.fn();
const stopSharing = vi.fn();
vi.mock("@/lib/actions/shared-project-actions", () => ({
  getTakingOut: (...args: unknown[]) => getTakingOut(...args),
  takeOutOfSharedProjects: (...args: unknown[]) => takeOutOfSharedProjects(...args),
  getStoppingSharing: (...args: unknown[]) => getStoppingSharing(...args),
  stopSharing: (...args: unknown[]) => stopSharing(...args),
}));

const { TakeOutDialog } = await import("./take-out-dialog");
const { StopSharingDialog } = await import("./stop-sharing-dialog");

const onOpenChange = vi.fn();
const onDone = vi.fn();

const row = (code: string, name: string, goes: number, stays: number) => ({
  id: code,
  label: `DMC ${code}`,
  name,
  hexColor: null,
  goes,
  stays,
});

const GUITAR: TakingOut = {
  others: ["Sugar Skull", "Marigolds"],
  hasFabric: true,
  ticked: 2,
  isMixed: false,
  rows: [row("310", "Black", 1, 2), row("740", "Tangerine", 0, 1)],
};

const TRIO: StoppingSharing = {
  projects: ["Sugar Skull", "Marigolds", "Guitar"],
  hasFabric: true,
  isMixed: false,
  unrecorded: [],
};

beforeEach(() => vi.clearAllMocks());

async function takeOutBox(takingOut: Partial<TakingOut> = {}) {
  getTakingOut.mockResolvedValue({ success: true, takingOut: { ...GUITAR, ...takingOut } });
  render(
    <TakeOutDialog
      open
      onOpenChange={onOpenChange}
      sharedProjects={{ id: "g1", name: "Day of the Dead Trio" }}
      project={{ id: "p3", name: "Guitar" }}
    />,
  );
  const box = await screen.findByRole("dialog", {
    name: "Take Guitar out of Day of the Dead Trio?",
  });
  await within(box).findByText(/of its own again/);
  return within(box);
}

async function stopBox(stopping: Partial<StoppingSharing> = {}) {
  getStoppingSharing.mockResolvedValue({ success: true, stopping: { ...TRIO, ...stopping } });
  render(
    <StopSharingDialog
      open
      onOpenChange={onOpenChange}
      sharedProjects={{ id: "g1", name: "Day of the Dead Trio" }}
      onDone={onDone}
    />,
  );
  const box = await screen.findByRole("dialog", { name: "Stop sharing Day of the Dead Trio?" });
  await within(box).findByText(/of (its|their) own again/);
  return within(box);
}

describe("the box that takes a project out", () => {
  it("says what the project and the others go back to, in the canon's words", async () => {
    const box = await takeOutBox();

    for (const sentence of [
      "Guitar gets a supply list of its own again: the 2 colours ticked for it, each with its own need.",
      "Sugar Skull and Marigolds go on sharing, and their need is worked out again without Guitar.",
      "Guitar stays on the fabric it is on.",
      "Thread stays counted where it is recorded now, so the split can come out uneven. You can change Guitar's Have afterwards.",
    ]) {
      expect(box.getByText(sentence)).toBeInTheDocument();
    }
  });

  it("shows the thread that goes with it and what stays", async () => {
    const box = await takeOutBox();

    expect(box.getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual([
      "Thread you have",
      "With Guitar",
      "Stays",
    ]);
    expect(
      box
        .getAllByRole("row")
        .slice(1)
        .map((each) =>
          within(each)
            .getAllByRole("cell")
            .map((cell) => cell.textContent),
        ),
    ).toEqual([
      ["DMC 310 Black", "1", "2"],
      ["DMC 740 Tangerine", "0", "1"],
    ]);
  });

  it("speaks of one other project, one colour and no fabric as such", async () => {
    const box = await takeOutBox({ others: ["Marigolds"], ticked: 1, hasFabric: false });

    expect(
      box.getByText(
        "Guitar gets a supply list of its own again: the 1 colour ticked for it, with its own need.",
      ),
    ).toBeInTheDocument();
    expect(
      box.getByText("Marigolds goes on sharing, and its need is worked out again without Guitar."),
    ).toBeInTheDocument();
    expect(box.getByText("Fabric doesn't change.")).toBeInTheDocument();
  });

  it("speaks of supplies where beads or specialty items are among them", async () => {
    const box = await takeOutBox({ isMixed: true });

    for (const words of [
      "Guitar gets a supply list of its own again: the 2 supplies ticked for it, each with its own need.",
      "Supplies you have",
      "Supplies stay counted where they are recorded now, so the split can come out uneven. You can change Guitar's Have afterwards.",
    ]) {
      expect(box.getByText(words)).toBeInTheDocument();
    }
  });

  it("leaves the table out for a project with no colours", async () => {
    const box = await takeOutBox({ ticked: 0, rows: [] });

    expect(
      box.getByText("Guitar gets a supply list of its own again, with no colours on it yet."),
    ).toBeInTheDocument();
    expect(box.queryByRole("table")).not.toBeInTheDocument();
    expect(box.queryByText(/split can come out uneven/)).not.toBeInTheDocument();
  });

  it("does nothing until Take out is pressed, then closes", async () => {
    takeOutOfSharedProjects.mockResolvedValue({ success: true });
    const box = await takeOutBox();
    expect(takeOutOfSharedProjects).not.toHaveBeenCalled();

    await userEvent.click(box.getByRole("button", { name: "Take out" }));

    expect(takeOutOfSharedProjects).toHaveBeenCalledWith("g1", "p3");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("stays open with the reason when it is refused", async () => {
    takeOutOfSharedProjects.mockResolvedValue({ success: false, error: "Project not found" });
    const box = await takeOutBox();

    await userEvent.click(box.getByRole("button", { name: "Take out" }));

    expect(await box.findByRole("alert")).toHaveTextContent("Project not found");
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("cannot be pressed when the figures could not be read", async () => {
    getTakingOut.mockResolvedValue({ success: false, error: "Couldn't load this" });
    render(
      <TakeOutDialog
        open
        onOpenChange={onOpenChange}
        sharedProjects={{ id: "g1", name: "Trio" }}
        project={{ id: "p3", name: "Guitar" }}
      />,
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't load this");
    expect(screen.getByRole("button", { name: "Take out" })).toBeDisabled();
  });
});

describe("the box that stops sharing", () => {
  it("says what each project goes back to, in the canon's words", async () => {
    const box = await stopBox();

    for (const sentence of [
      "Sugar Skull, Marigolds and Guitar each get a supply list of their own again: the colours ticked for each, with its own need.",
      "Thread you have stays counted on the project it is recorded on now. Nothing is lost.",
      "A need you typed for them together is dropped.",
      "Each project stays on the fabric it is on.",
      "The name Day of the Dead Trio is deleted.",
    ]) {
      expect(box.getByText(sentence)).toBeInTheDocument();
    }
  });

  it("names each colour and how many are no longer recorded, in place of Nothing is lost", async () => {
    const lost = { hexColor: null, unit: "skein" as const };
    const box = await stopBox({
      unrecorded: [
        { id: "a", label: "DMC 740", name: "Tangerine", inHand: 1, ...lost },
        { id: "b", label: "Mill Hill 00123", name: "Cream", inHand: 2, ...lost, unit: "pack" },
      ],
    });

    expect(
      box.getByText(
        "No project is ticked for DMC 740 Tangerine, so its 1 skein will no longer be recorded.",
      ),
    ).toBeInTheDocument();
    expect(
      box.getByText(
        "No project is ticked for Mill Hill 00123 Cream, so its 2 packs will no longer be recorded.",
      ),
    ).toBeInTheDocument();
    expect(box.queryByText(/Nothing is lost/)).not.toBeInTheDocument();
  });

  it("speaks of supplies where beads or specialty items are among them", async () => {
    const box = await stopBox({ isMixed: true });

    expect(
      box.getByText(
        "Supplies you have stay counted on the project they are recorded on now. Nothing is lost.",
      ),
    ).toBeInTheDocument();
  });

  it("speaks of a single project, and of none with fabric, as such", async () => {
    const box = await stopBox({ projects: ["Sugar Skull"], hasFabric: false });

    expect(
      box.getByText(
        "Sugar Skull gets a supply list of its own again: the colours ticked for it, each with its own need.",
      ),
    ).toBeInTheDocument();
    expect(box.getByText("Fabric doesn't change.")).toBeInTheDocument();
  });

  it("does nothing until Stop sharing is pressed, then closes", async () => {
    stopSharing.mockResolvedValue({ success: true });
    const box = await stopBox();
    expect(stopSharing).not.toHaveBeenCalled();

    await userEvent.click(box.getByRole("button", { name: "Stop sharing" }));

    expect(stopSharing).toHaveBeenCalledWith("g1");
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onDone).toHaveBeenCalled();
  });
});
