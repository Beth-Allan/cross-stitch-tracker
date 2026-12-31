import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, userEvent, within } from "@/__tests__/test-utils";
import type { ProjectToShare } from "@/types/shared-projects";

const getProjectsToShare = vi.fn();
const startSharedProjects = vi.fn();
const addToSharedProjects = vi.fn();
vi.mock("@/lib/actions/shared-project-actions", () => ({
  getProjectsToShare: () => getProjectsToShare(),
  startSharedProjects: (...args: unknown[]) => startSharedProjects(...args),
  addToSharedProjects: (...args: unknown[]) => addToSharedProjects(...args),
}));

const { ShareSuppliesDialog } = await import("./share-supplies-dialog");

const row = (id: string, name: string, rest: Partial<ProjectToShare> = {}): ProjectToShare => ({
  id,
  name,
  status: "UNSTARTED",
  coverUrl: null,
  whyNot: null,
  ...rest,
});

const PROJECTS = [
  row("kit", "Autumn Wreath Kit", {
    whyNot: "A kit comes with its own supplies, so it can't share",
  }),
  row("guitar", "Guitar"),
  row("fox", "Little Fox", { whyNot: "Already shared, in Woodland Smalls" }),
  row("marigolds", "Marigolds", { status: "KITTING" }),
  row("skull", "Sugar Skull", { status: "IN_PROGRESS" }),
];

const onDone = vi.fn();
const onOpenChange = vi.fn();

function open(target: React.ComponentProps<typeof ShareSuppliesDialog>["target"]) {
  render(<ShareSuppliesDialog open onOpenChange={onOpenChange} target={target} onDone={onDone} />);
}

beforeEach(() => {
  vi.clearAllMocks();
  getProjectsToShare.mockResolvedValue({ success: true, projects: PROJECTS });
});

describe("starting from a project", () => {
  it("puts this project first, ticked for good, and says why a row cannot share", async () => {
    open({ startFrom: "skull" });

    const boxes = await screen.findAllByRole("checkbox");
    expect(boxes.map((box) => box.closest("label")?.textContent)).toEqual([
      "Sugar SkullThis project",
      "Autumn Wreath KitA kit comes with its own supplies, so it can't share",
      "GuitarUnstarted",
      "Little FoxAlready shared, in Woodland Smalls",
      "MarigoldsKitting",
    ]);
    expect(boxes[0]).toBeChecked();
    expect(boxes.map((box) => (box as HTMLInputElement).disabled)).toEqual([
      true,
      true,
      false,
      true,
      false,
    ]);
    expect(
      screen.getByText(
        "Each project stays its own, with its own chart, status and sessions. Their supply lists become one, bought and ticked once. Nothing you have ticked is lost.",
      ),
    ).toBeInTheDocument();
  });

  it("counts the ticks, and starts them under the name with this project first", async () => {
    startSharedProjects.mockResolvedValue({ success: true, sharedProjectsId: "g1" });
    open({ startFrom: "skull" });

    await userEvent.click(await screen.findByRole("checkbox", { name: /Marigolds/ }));
    expect(screen.getByRole("button", { name: "Share 2 projects" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("checkbox", { name: /Guitar/ }));
    await userEvent.type(screen.getByLabelText("Name"), "Day of the Dead Trio");
    await userEvent.click(screen.getByRole("button", { name: "Share 3 projects" }));

    expect(startSharedProjects).toHaveBeenCalledWith({
      name: "Day of the Dead Trio",
      projectIds: ["skull", "marigolds", "guitar"],
    });
    expect(onDone).toHaveBeenCalledWith("g1");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("starts with this project alone", async () => {
    startSharedProjects.mockResolvedValue({ success: true, sharedProjectsId: "g1" });
    open({ startFrom: "skull" });

    await userEvent.type(await screen.findByLabelText("Name"), "Trio");
    await userEvent.click(await screen.findByRole("button", { name: "Share 1 project" }));

    expect(startSharedProjects).toHaveBeenCalledWith({ name: "Trio", projectIds: ["skull"] });
  });

  it("keeps a tick on a project the search hides", async () => {
    open({ startFrom: "skull" });

    await userEvent.click(await screen.findByRole("checkbox", { name: /Marigolds/ }));
    await userEvent.type(screen.getByLabelText("Search your projects"), "gui");

    expect(screen.queryByRole("checkbox", { name: /Marigolds/ })).not.toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /Guitar/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Share 2 projects" })).toBeInTheDocument();
  });

  it("stays open with the reason when it is refused", async () => {
    startSharedProjects.mockResolvedValue({ success: false, error: "Give them a name" });
    open({ startFrom: "skull" });

    await userEvent.click(await screen.findByRole("button", { name: "Share 1 project" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Give them a name");
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(onDone).not.toHaveBeenCalled();
  });

  it.each([
    ["answers with a failure", () => Promise.resolve({ success: false, error: "No luck" })],
    ["never answers", () => Promise.reject(new Error("offline"))],
  ])("says so when the list %s, and offers nothing to share", async (_, answer) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    getProjectsToShare.mockImplementation(answer);
    open({ startFrom: "skull" });

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Share/ })).toBeDisabled();
  });
});

describe("adding to shared projects", () => {
  it("asks for no name, and adds what is ticked", async () => {
    addToSharedProjects.mockResolvedValue({ success: true });
    open({ addTo: "g1" });

    const dialog = await screen.findByRole("dialog");
    await userEvent.click(await within(dialog).findByRole("checkbox", { name: /Marigolds/ }));
    expect(within(dialog).queryByLabelText("Name")).not.toBeInTheDocument();
    expect(within(dialog).queryByText("This project")).not.toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Share 1 project" }));

    expect(addToSharedProjects).toHaveBeenCalledWith("g1", { projectIds: ["marigolds"] });
    expect(onDone).toHaveBeenCalledWith("g1");
  });

  it("has nothing to press until one is ticked", async () => {
    open({ addTo: "g1" });

    await screen.findByRole("checkbox", { name: /Marigolds/ });
    expect(screen.getByRole("button", { name: /^Share/ })).toBeDisabled();
  });
});
