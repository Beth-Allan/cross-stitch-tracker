import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, userEvent } from "@/__tests__/test-utils";
import type { SharedProjects, SharedSupplyRow } from "@/types/shared-projects";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const renameSharedProjects = vi.fn();
const stopSharing = vi.fn();
vi.mock("@/lib/actions/shared-project-actions", () => ({
  addToSharedProjects: vi.fn(),
  getProjectsToShare: vi.fn().mockResolvedValue({ success: true, projects: [] }),
  renameSharedProjects: (...args: unknown[]) => renameSharedProjects(...args),
  startSharedProjects: vi.fn(),
  getStoppingSharing: vi.fn().mockResolvedValue({
    success: true,
    stopping: {
      projects: ["Sugar Skull", "Marigolds"],
      hasFabric: false,
      isMixed: false,
      unrecorded: [],
    },
  }),
  stopSharing: (...args: unknown[]) => stopSharing(...args),
}));

vi.mock("@/lib/actions/shared-fabric-actions", () => ({}));
vi.mock("@/lib/actions/fabric-actions", () => ({}));
vi.mock("@/lib/actions/shared-supply-actions", () => ({}));
vi.mock("@/lib/actions/supply-actions", () => ({}));

const { SharedProjectsPage } = await import("./shared-projects-page");

const TRIO: SharedProjects = {
  id: "g1",
  name: "Day of the Dead Trio",
  projects: [
    {
      id: "p1",
      chartId: "c1",
      name: "Sugar Skull",
      status: "IN_PROGRESS",
      percent: 40,
      coverKey: "covers/c1/thumb.webp",
      fabric: null,
    },
    {
      id: "p2",
      chartId: "c2",
      name: "Marigolds",
      status: "FINISHED",
      percent: 100,
      coverKey: null,
      fabric: null,
    },
  ],
};

function page(shared = TRIO, supplies: SharedSupplyRow[] = []) {
  render(
    <SharedProjectsPage
      shared={shared}
      supplies={supplies}
      imageUrls={{ "covers/c1/thumb.webp": "https://r2.example.com/thumb.webp?signed" }}
    />,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => [] }));
});

describe("the shared projects' page", () => {
  it("names them, counts them, and lists each project with its status and progress", () => {
    page();

    expect(screen.getByRole("heading", { level: 1, name: "Day of the Dead Trio" })).toBeVisible();
    expect(screen.getByText("2 projects · one supply list")).toBeInTheDocument();
    const [skull, marigolds] = screen.getAllByRole("listitem");
    expect(skull).toHaveTextContent("Sugar SkullStitching40%");
    expect(marigolds).toHaveTextContent("MarigoldsFinished100%");
    expect(screen.getByRole("link", { name: /Sugar Skull/ })).toHaveAttribute("href", "/charts/c1");
    expect(skull.querySelector("img")).toHaveAttribute(
      "src",
      "https://r2.example.com/thumb.webp?signed",
    );
  });

  it("says 1 project for one, and leaves off what later items bring", async () => {
    page({ ...TRIO, projects: TRIO.projects.slice(0, 1) });

    expect(screen.getByText("1 project · one supply list")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Fabric" })).toBeVisible();
    expect(screen.queryByText(/Stitched size/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Shared projects actions" }));
    const items = await screen.findAllByRole("menuitem");
    expect(items.map((item) => item.textContent)).toEqual(["Rename", "Stop sharing…"]);
  });

  it("lists what they need under Supplies, once there is a colour", () => {
    page(TRIO, [
      {
        kind: "thread",
        supplyId: "t1",
        brand: "DMC",
        code: "310",
        name: "Black",
        hexColor: "#000000",
        usedBy: "All 2",
        isUsed: true,
        workedOut: 2,
        typed: null,
        need: 2,
        mustChoose: false,
        joinedSince: [],
        have: 0,
        soFar: [],
        removing: {
          from: ["Sugar Skull", "Marigolds"],
          need: false,
          stitches: false,
          parts: false,
        },
      },
    ]);

    expect(screen.getByRole("heading", { name: "Supplies" })).toBeVisible();
    expect(screen.getByRole("row", { name: /310/ })).toBeVisible();
  });

  it("shows Supplies before any colour, with its search row", () => {
    page();

    expect(screen.getByRole("heading", { name: "Supplies" })).toBeVisible();
    expect(screen.getByRole("combobox")).toBeVisible();
    expect(screen.getByText("0 colours")).toBeVisible();
  });

  it("opens the box that adds projects", async () => {
    page();

    await userEvent.click(screen.getByRole("button", { name: "Add project" }));

    expect(
      await screen.findByRole("dialog", { name: "Share supplies with other projects" }),
    ).toBeInTheDocument();
  });

  it("stops sharing from the menu, and goes back to her projects", async () => {
    stopSharing.mockResolvedValue({ success: true });
    page();

    await userEvent.click(screen.getByRole("button", { name: "Shared projects actions" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Stop sharing…" }));
    const button = await screen.findByRole("button", { name: "Stop sharing" });
    await vi.waitFor(() => expect(button).toBeEnabled());
    await userEvent.click(button);

    expect(stopSharing).toHaveBeenCalledWith("g1");
    expect(push).toHaveBeenCalledWith("/charts");
  });

  it("renames in place from the pencil", async () => {
    renameSharedProjects.mockResolvedValue({ success: true });
    page();

    await userEvent.click(screen.getByRole("button", { name: "Edit name" }));
    const box = screen.getByRole("textbox", { name: "Name" });
    expect(box).toHaveFocus();
    await userEvent.clear(box);
    await userEvent.type(box, "Trio{Enter}");

    expect(renameSharedProjects).toHaveBeenCalledWith("g1", { name: "Trio" });
    expect(await screen.findByRole("heading", { level: 1 })).toBeInTheDocument();
  });

  it("renames from the menu too, with the box ready to type in", async () => {
    page();

    await userEvent.click(screen.getByRole("button", { name: "Shared projects actions" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Rename" }));

    await vi.waitFor(() => expect(screen.getByRole("textbox", { name: "Name" })).toHaveFocus());
  });

  it("keeps what she typed, with the reason, when the name is refused", async () => {
    renameSharedProjects.mockResolvedValue({ success: false, error: "Give them a name" });
    page();

    await userEvent.click(screen.getByRole("button", { name: "Edit name" }));
    await userEvent.clear(screen.getByRole("textbox", { name: "Name" }));
    await userEvent.click(screen.getByRole("button", { name: "Save name" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Give them a name");
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue("");
  });

  it("puts the name back on Escape", async () => {
    page();

    await userEvent.click(screen.getByRole("button", { name: "Edit name" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Name" }), " and more{Escape}");

    expect(screen.getByRole("heading", { level: 1, name: "Day of the Dead Trio" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Edit name" })).toHaveFocus();
    expect(renameSharedProjects).not.toHaveBeenCalled();
  });
});
