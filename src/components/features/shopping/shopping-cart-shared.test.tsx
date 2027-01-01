import { beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import { createMockTotal } from "@/__tests__/mocks";
import { render, screen, userEvent, waitFor, within } from "@/__tests__/test-utils";
import { setKitUpFirst } from "@/lib/actions/chart-actions";
import { saveSharedHave } from "@/lib/actions/shared-supply-actions";
import { updateSupplyAcquired } from "@/lib/actions/shopping-cart-actions";
import type {
  SharedShoppingEntry,
  SharedShoppingNeed,
  ShoppingCartProject,
  ShoppingList,
  ShoppingSupplyNeed,
} from "@/types/dashboard";
import { ShoppingCart } from "./shopping-cart";

vi.mock("@/lib/actions/chart-actions", () => ({
  setKitUpFirst: vi.fn().mockResolvedValue({ success: true }),
}));
vi.mock("@/lib/actions/shopping-cart-actions", () => ({
  updateSupplyAcquired: vi.fn().mockResolvedValue({ success: true }),
}));
vi.mock("@/lib/actions/shared-supply-actions", () => ({
  saveSharedHave: vi.fn().mockResolvedValue({ success: true, have: 1 }),
}));
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

const SELECTED = "shopping-cart-selected-projects";

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
});

const black = {
  supplyId: "dmc-310",
  brandName: "DMC",
  lineName: null,
  code: "310",
  colorName: "Black",
  hexColor: "#000000",
  quantityRequired: 1,
  quantityAcquired: 0,
  unit: "skeins",
} satisfies SharedShoppingNeed;

function sharedProject(
  id: string,
  name: string,
  overrides: Partial<SharedShoppingEntry["projects"][number]> = {},
): SharedShoppingEntry["projects"][number] {
  return {
    id,
    chartId: `chart-${id}`,
    name,
    status: "UNSTARTED",
    coverKey: null,
    hasFabric: false,
    canKitUpFirst: true,
    kitUpFirst: false,
    ...overrides,
  };
}

const noPiece = (projectId: string, projectName: string) => ({
  projectId,
  projectName,
  stitchesWide: 64,
  stitchesHigh: 50,
  hasFabric: false,
  fabricName: null,
});

const trio: SharedShoppingEntry = {
  sharedProjectsId: "trio",
  name: "Day of the Dead Trio",
  projects: [
    sharedProject("sugar", "Sugar Skull", { kitUpFirst: true }),
    sharedProject("guitar", "Guitar", { status: "IN_PROGRESS" }),
    sharedProject("marigold", "Marigolds", { hasFabric: true, canKitUpFirst: false }),
  ],
  threads: [
    black,
    {
      ...black,
      supplyId: "dmc-b5200",
      code: "B5200",
      colorName: "Snow White",
      quantityAcquired: 3,
    },
  ],
  beads: [],
  specialty: [],
  fabrics: [noPiece("sugar", "Sugar Skull"), noPiece("guitar", "Guitar")],
};

const sampler: ShoppingCartProject = {
  projectId: "sampler",
  chartId: "chart-sampler",
  projectName: "Halloween Sampler",
  designerName: null,
  coverThumbnailUrl: null,
  focalPointX: null,
  focalPointY: null,
  status: "KITTING",
  threadCount: 1,
  beadCount: 0,
  specialtyCount: 0,
  fabricNeeded: false,
  hasFabric: true,
  kitUpFirst: true,
  canKitUpFirst: true,
  total: createMockTotal(0),
};

const samplerBlack: ShoppingSupplyNeed = {
  ...black,
  junctionId: "sampler-black",
  quantityRequired: 2,
  projectId: "sampler",
  projectName: "Halloween Sampler",
};

function renderCart(
  shared: Partial<SharedShoppingEntry> = {},
  unshared: Partial<ShoppingList["unshared"]> = {},
) {
  const data: ShoppingList = {
    unshared: {
      projects: [sampler],
      threads: [samplerBlack],
      beads: [],
      specialty: [],
      fabrics: [],
      ...unshared,
    },
    shared: [{ ...trio, ...shared }],
  };
  return { user: userEvent.setup(), ...render(<ShoppingCart data={data} imageUrls={{}} />) };
}

const openTrio = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole("button", { name: "Expand Day of the Dead Trio supplies" }));

const rowOf = (code: string) =>
  screen.getByText(code).closest<HTMLElement>("div.py-1\\.5, div.rounded-lg")!;

describe("shared projects in By Project", () => {
  it("are one entry under a heading of their own, above every other heading", () => {
    renderCart();

    const headings = screen
      .getAllByRole("group")
      .filter((group) => group.hasAttribute("aria-labelledby"));
    expect(within(headings[0]).getByText("Shared projects")).toBeInTheDocument();
    expect(within(headings[1]).getByText("Kit up first")).toBeInTheDocument();

    const shared = within(headings[0]);
    expect(shared.getByText("Day of the Dead Trio")).toBeInTheDocument();
    expect(shared.getByText("3 projects")).toBeInTheDocument();
    expect(shared.getByText("Sugar Skull, Guitar, Marigolds")).toBeInTheDocument();
    // DMC 310, and two projects with no fabric
    expect(shared.getByText("3 items needed")).toBeInTheDocument();
    expect(shared.getAllByRole("checkbox")).toHaveLength(1);
  });

  it("are all ticked and unticked at once, and the count counts each of them", async () => {
    const { user } = renderCart();
    expect(screen.getByText("0 of 4 projects selected")).toBeInTheDocument();

    await user.click(screen.getByRole("checkbox", { name: "Select Day of the Dead Trio" }));
    expect(screen.getByText("3 of 4 projects selected")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(SELECTED)!)).toEqual(["sugar", "guitar", "marigold"]);

    await user.click(screen.getByRole("checkbox", { name: "Deselect Day of the Dead Trio" }));
    expect(screen.getByText("0 of 4 projects selected")).toBeInTheDocument();
  });

  it("are ticked by their heading's own Select all", async () => {
    const { user } = renderCart();

    await user.click(screen.getByRole("button", { name: "Select all shared projects" }));

    expect(screen.getByText("3 of 4 projects selected")).toBeInTheDocument();
  });

  it("are ticked while any of them was ticked before they shared", () => {
    localStorage.setItem(SELECTED, JSON.stringify(["guitar"]));
    renderCart();

    expect(screen.getByText("3 of 4 projects selected")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Deselect Day of the Dead Trio" })).toBeChecked();
  });

  it("are one chip on the bar, which takes them all off", async () => {
    localStorage.setItem(SELECTED, JSON.stringify(["sugar", "guitar", "marigold", "sampler"]));
    const { user } = renderCart();

    await user.click(screen.getByRole("button", { name: "Remove Day of the Dead Trio" }));

    expect(screen.getByText("1 of 4 projects selected")).toBeInTheDocument();
  });

  it("are found by their own name and by a project's", async () => {
    const { user } = renderCart();
    const search = screen.getByLabelText("Search projects");

    await user.type(search, "guitar");
    expect(await screen.findByText("0 of 3 visible selected")).toBeInTheDocument();
    expect(screen.getByText("Day of the Dead Trio")).toBeInTheDocument();

    await user.clear(search);
    await user.type(search, "trio");
    expect(await screen.findByText("0 of 3 visible selected")).toBeInTheDocument();
  });

  it("open to one line a colour, with more in hand shown as it is", async () => {
    localStorage.setItem(SELECTED, JSON.stringify(["sampler"]));
    const { user } = renderCart();
    await openTrio(user);

    expect(screen.getByText("Threads (2)")).toBeInTheDocument();
    expect(within(rowOf("DMC B5200")).getByText("3/1")).toBeInTheDocument();
    expect(within(rowOf("DMC 310")).getByText("0/1")).toBeInTheDocument();
    expect(within(rowOf("DMC 310")).getByText("Also in Halloween Sampler")).toBeInTheDocument();
  });

  it("name each project with no fabric, and never the one with a piece", async () => {
    const { user } = renderCart();
    await openTrio(user);

    expect(screen.getAllByText("Needs fabric").map((line) => line.parentElement)).toEqual([
      expect.toSatisfy(
        (line) => line.textContent === "Needs fabric · Sugar Skull · 64 × 50 stitches",
      ),
      expect.toSatisfy((line) => line.textContent === "Needs fabric · Guitar · 64 × 50 stitches"),
    ]);
  });

  it("list each project with its status and its own bag once opened", async () => {
    const { user } = renderCart();
    expect(screen.queryByRole("list", { name: "The projects" })).not.toBeInTheDocument();
    await openTrio(user);

    const rows = within(screen.getByRole("list", { name: "The projects" })).getAllByRole(
      "listitem",
    );
    expect(
      rows.map((row) => within(row).queryByRole("button")?.getAttribute("aria-pressed")),
    ).toEqual(["true", "false", undefined]);
    expect(within(rows[1]).getByText("Stitching")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Kit up Guitar first" }));
    expect(setKitUpFirst).toHaveBeenCalledExactlyOnceWith("chart-guitar", true);
  });

  it("say all bought but the fabric while one of unknown size has none", () => {
    renderCart({ threads: [trio.threads[1]], fabrics: [] });
    expect(screen.getByText("all bought but the fabric")).toBeInTheDocument();
  });

  it("do not wait on fabric for a finished project", () => {
    renderCart({
      projects: [
        sharedProject("sugar", "Sugar Skull", { status: "FINISHED" }),
        sharedProject("guitar", "Guitar", { hasFabric: true }),
      ],
      threads: [trio.threads[1]],
      fabrics: [],
    });
    expect(screen.getByText("all bought")).toBeInTheDocument();
  });

  it("are left out while they need nothing at all", () => {
    renderCart({ threads: [], fabrics: [] });
    expect(screen.queryByText("Shared projects")).not.toBeInTheDocument();
    expect(screen.getByText("0 of 1 project selected")).toBeInTheDocument();
  });

  it("save a have once, for all of them together", async () => {
    const { user } = renderCart();
    await openTrio(user);

    await user.click(within(rowOf("DMC 310")).getByRole("button", { name: "Increment quantity" }));

    await waitFor(() =>
      expect(saveSharedHave).toHaveBeenCalledExactlyOnceWith("trio", {
        kind: "thread",
        supplyId: "dmc-310",
        have: 1,
      }),
    );
    expect(updateSupplyAcquired).not.toHaveBeenCalled();
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Supply quantity updated"));
  });

  it("say so when that save fails", async () => {
    vi.mocked(saveSharedHave).mockResolvedValueOnce({ success: false, error: "Not saved" });
    const { user } = renderCart();
    await openTrio(user);

    await user.click(within(rowOf("DMC 310")).getByRole("button", { name: "Increment quantity" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Not saved"));
  });
});

describe("shared projects in By Supply Type", () => {
  beforeEach(() => {
    localStorage.setItem(SELECTED, JSON.stringify(["sugar", "guitar", "marigold", "sampler"]));
    localStorage.setItem("shopping-cart-view-mode", "by-supply");
  });

  it("are named once beside a project that needs the colour too, with the needs added", () => {
    renderCart();

    const row = within(rowOf("DMC 310"));
    expect(row.getByText("Black · Day of the Dead Trio, Halloween Sampler")).toBeInTheDocument();
    expect(row.getByText("0/3")).toBeInTheDocument();
  });

  it("take one share of a total she types", async () => {
    const { user } = renderCart();
    const row = within(rowOf("DMC 310"));

    await user.click(row.getByText("0/3"));
    await user.clear(row.getByRole("spinbutton"));
    await user.type(row.getByRole("spinbutton"), "3{Enter}");

    await waitFor(() =>
      expect(updateSupplyAcquired).toHaveBeenCalledExactlyOnceWith("thread", "sampler-black", 2),
    );
    expect(saveSharedHave).toHaveBeenCalledExactlyOnceWith("trio", {
      kind: "thread",
      supplyId: "dmc-310",
      have: 1,
    });
  });

  it("say which project a reason is about only once", () => {
    const soFar = "Guitar: 1 of 3 parts in. More may be needed.";
    renderCart({ threads: [{ ...black, soFar }] });
    expect(screen.getByText(soFar)).toBeInTheDocument();
  });

  it("name the project in a reason when it is the only one sharing", () => {
    renderCart({
      projects: [sharedProject("guitar", "Guitar")],
      threads: [{ ...black, soFar: "1 of 3 parts in. More may be needed." }],
      fabrics: [],
    });
    expect(screen.getByText("Guitar: 1 of 3 parts in. More may be needed.")).toBeInTheDocument();
  });

  it("name them under each of their projects that needs fabric", () => {
    renderCart();
    expect(screen.getAllByText("64 × 50 stitches · one of Day of the Dead Trio")).toHaveLength(2);
  });
});

describe("shared projects on the Shopping List tab", () => {
  it("are one line a colour, with the fabric named for each project", async () => {
    localStorage.setItem(SELECTED, JSON.stringify(["sugar", "guitar", "marigold"]));
    const { user } = renderCart();

    await user.click(screen.getByRole("tab", { name: /Shopping List/ }));

    const lines = screen
      .getAllByRole("button", { pressed: false })
      .map((line) => line.textContent)
      .filter((text) => text?.includes("—"));
    expect(lines).toEqual([
      "DMC 310 Black — Day of the Dead Trio1 skein",
      "Fabric for Sugar Skull — 64 x 50 stitches · Day of the Dead Trio1 piece",
      "Fabric for Guitar — 64 x 50 stitches · Day of the Dead Trio1 piece",
    ]);
  });

  it("bring a colour crossed off back when they need more of it", async () => {
    localStorage.setItem(SELECTED, JSON.stringify(["sugar", "guitar", "marigold"]));
    const { user, unmount } = renderCart();
    await user.click(screen.getByRole("tab", { name: /Shopping List/ }));
    await user.click(screen.getByRole("button", { name: /DMC 310/ }));
    expect(screen.getByRole("button", { name: /DMC 310/, pressed: true })).toBeInTheDocument();
    unmount();

    const { user: later } = renderCart({ threads: [{ ...black, quantityRequired: 3 }] });
    await later.click(screen.getByRole("tab", { name: /Shopping List/ }));

    expect(screen.getByRole("button", { name: /DMC 310/, pressed: false })).toBeInTheDocument();
  });
});
