import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, userEvent, within } from "@/__tests__/test-utils";
import { createMockFabric, createMockFabricBrand, createMockSharedPiece } from "@/__tests__/mocks";
import type { SharedPiece, SharedProject } from "@/types/shared-projects";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const getFabricForSharedProjects = vi.fn();
const saveSharedFabric = vi.fn();
vi.mock("@/lib/actions/shared-fabric-actions", () => ({
  getFabricForSharedProjects: (...args: unknown[]) => getFabricForSharedProjects(...args),
  saveSharedFabric: (...args: unknown[]) => saveSharedFabric(...args),
}));
const createFabric = vi.fn();
vi.mock("@/lib/actions/fabric-actions", () => ({
  createFabric: (...args: unknown[]) => createFabric(...args),
}));

const { SharedFabricCard } = await import("./shared-fabric-card");

const onPiece = (id: string, name: string, stitchesWide: number, overCount = 2) => ({
  id,
  name,
  stitchesWide,
  stitchesHigh: 50,
  overCount,
});
const SKULL = onPiece("p1", "Sugar Skull", 64);
const MARIGOLDS = onPiece("p2", "Marigolds", 58, 1);
const GUITAR = onPiece("p3", "Guitar", 61);
const CASTLE = onPiece("p9", "Castle", 0);

const SPARE = createMockSharedPiece({ id: "spare", name: "Driftwood", count: 32, type: "Linen" });
const SHARED = createMockSharedPiece({ id: "shared", projects: [SKULL, MARIGOLDS] });
const OWN = createMockSharedPiece({
  id: "own",
  name: "White Aida",
  count: 14,
  type: "Aida",
  shortestEdgeInches: 8,
  longestEdgeInches: 8,
  projects: [GUITAR],
});

function cardOf(pieces: Record<string, SharedPiece>) {
  const projects = [SKULL, MARIGOLDS, GUITAR].map(({ id, name }): SharedProject => ({
    id,
    name,
    chartId: `${id}-chart`,
    status: "UNSTARTED",
    percent: 0,
    coverKey: null,
    fabric: pieces[id] ?? null,
  }));
  return <SharedFabricCard sharedProjectsId="g1" projects={projects} imageUrls={{}} />;
}

const card = (pieces: Record<string, SharedPiece> = {}) => render(cardOf(pieces));

const SIZES = "Stitched size on this piece";
const textOf = (items: HTMLElement[]) => items.map((row) => row.textContent);
const sizes = () =>
  textOf(within(screen.getByRole("list", { name: SIZES })).getAllByRole("listitem"));
const rows = () =>
  textOf(
    screen
      .queryAllByRole("listitem")
      .filter((row) => !screen.queryByRole("list", { name: SIZES })?.contains(row)),
  );

async function open(button: string, title: string) {
  await userEvent.click(screen.getByRole("button", { name: button }));
  const box = within(await screen.findByRole("dialog", { name: title }));
  await box.findAllByRole("radio");
  return box;
}

beforeEach(() => {
  vi.clearAllMocks();
  saveSharedFabric.mockResolvedValue({ success: true });
  getFabricForSharedProjects.mockResolvedValue({
    success: true,
    pieces: [SHARED, OWN, SPARE],
    fabricBrands: [{ ...createMockFabricBrand({ id: "fb-1" }), _count: { fabrics: 1 } }],
  });
});

describe("the Fabric card", () => {
  it("has a row for each project before any of them has fabric", () => {
    card();

    expect(rows()).toEqual([
      "Sugar SkullNo fabric yetChoose",
      "MarigoldsNo fabric yetChoose",
      "GuitarNo fabric yetChoose",
    ]);
  });

  it("shows the piece two of them are on once, above the third's row", () => {
    card({ p1: SHARED, p2: SHARED, p3: OWN });

    const piece = screen.getByText("Antique White");
    expect(screen.getByText('Zweigart · 28ct Evenweave · 18" x 27"')).toBeVisible();
    expect(sizes()).toHaveLength(2);
    expect(rows()).toEqual(['GuitarWhite Aida · 14ct Aida · 8" x 8"Change']);
    expect(
      piece.compareDocumentPosition(screen.getByText("Guitar")) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("names a project on the piece that no longer shares, and leaves out a size not recorded", () => {
    const withCastle = { ...OWN, longestEdgeInches: 0, projects: [GUITAR, CASTLE] };
    card({ p3: withCastle });

    expect(screen.getByText("Zweigart · 14ct Aida")).toBeVisible();
    expect(sizes()).toEqual([
      'Guitar61 x 50 stitches · over 28.8" x 7.2"',
      "CastleNo width and height recorded",
    ]);
    expect(screen.queryByText(/^Piece /)).not.toBeInTheDocument();
    expect(rows()).toHaveLength(2);
  });

  it("lists each design's stitched size on the piece they share, with no verdict", () => {
    card({ p1: SHARED, p2: SHARED, p3: OWN });

    // 28 count over 2 is 14 stitches to the inch, and over 1 is 28
    expect(sizes()).toEqual([
      'Sugar Skull64 x 50 stitches · over 24.6" x 3.6"',
      'Marigolds58 x 50 stitches2.1" x 1.8"',
    ]);
    expect(screen.getByText('Piece 18" x 27"')).toBeVisible();
    expect(screen.getByText("Stitched size only, with no margin added.")).toBeVisible();
    expect(screen.queryByText(/fits|too small/i)).not.toBeInTheDocument();
  });

  it("lists no sizes for a piece with one project on it", () => {
    card({ p3: OWN });

    expect(screen.queryByText(SIZES)).not.toBeInTheDocument();
  });
});

describe("“Fabric for…”", () => {
  it("opens with nothing picked or ticked, and offers each piece with who is on it", async () => {
    card({ p2: SHARED, p3: OWN });
    const box = await open("Choose fabric for Sugar Skull", "Fabric for Sugar Skull");

    expect(box.getAllByRole("radio").map((radio) => radio.closest("label")?.textContent)).toEqual([
      'Antique WhiteZweigart · 28ct Evenweave · 18" x 27" · with Sugar Skull and Marigolds',
      'White AidaZweigart · 14ct Aida · 8" x 8" · with Guitar',
      'DriftwoodZweigart · 32ct Linen · 18" x 27"',
    ]);
    for (const radio of box.getAllByRole("radio")) expect(radio).not.toBeChecked();
    for (const tick of box.getAllByRole("checkbox")) expect(tick).not.toBeChecked();
    expect(box.getByRole("button", { name: "Save" })).toBeDisabled();
    expect(
      box.getByText("Leave these unticked to give Sugar Skull a piece of its own."),
    ).toBeVisible();
  });

  it("saves the piece for this project and the one ticked, and says nothing of the third", async () => {
    card();
    const box = await open("Choose fabric for Sugar Skull", "Fabric for Sugar Skull");

    await userEvent.click(box.getByRole("radio", { name: /Driftwood/ }));
    await userEvent.click(box.getByRole("checkbox", { name: "Marigolds" }));
    await userEvent.click(box.getByRole("button", { name: "Save" }));

    expect(saveSharedFabric).toHaveBeenCalledWith("g1", {
      fabricId: "spare",
      putOn: ["p1", "p2"],
    });
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("ticks every other project with Select all", async () => {
    card();
    const box = await open("Choose fabric for Sugar Skull", "Fabric for Sugar Skull");

    await userEvent.click(box.getByRole("button", { name: "Select all" }));
    await userEvent.click(box.getByRole("radio", { name: /Driftwood/ }));
    await userEvent.click(box.getByRole("button", { name: "Save" }));

    expect(saveSharedFabric).toHaveBeenCalledWith("g1", {
      fabricId: "spare",
      putOn: ["p1", "p2", "p3"],
    });
  });

  it("shows a project already on the piece she picks as on it, and that it stays", async () => {
    card({ p3: OWN });
    const box = await open("Choose fabric for Sugar Skull", "Fabric for Sugar Skull");

    await userEvent.click(box.getByRole("radio", { name: /White Aida/ }));

    expect(box.getByRole("checkbox", { name: "Marigolds" })).toBeEnabled();
    expect(box.getByRole("checkbox", { name: /Guitar/ })).toBeChecked();
    expect(box.getByRole("checkbox", { name: /Guitar/ })).toBeDisabled();
    expect(
      box.getByText("Guitar is on this piece already, and Sugar Skull joins it."),
    ).toBeVisible();
  });

  it("says which piece a project would come off", async () => {
    card({ p3: OWN });
    const box = await open("Choose fabric for Sugar Skull", "Fabric for Sugar Skull");

    expect(box.getByText("On White Aida now")).toBeVisible();
  });

  it("opens “Change” on the piece a project has to itself", async () => {
    card({ p3: OWN });
    const box = await open("Change fabric for Guitar", "Fabric for Guitar");

    expect(box.getByRole("radio", { name: /White Aida/ })).toBeChecked();
    for (const tick of box.getAllByRole("checkbox")) expect(tick).not.toBeChecked();
  });

  it("keeps what she picked, with the reason, when it is refused", async () => {
    saveSharedFabric.mockResolvedValue({ success: false, error: "Project not found" });
    card();
    const box = await open("Choose fabric for Sugar Skull", "Fabric for Sugar Skull");

    await userEvent.click(box.getByRole("radio", { name: /Driftwood/ }));
    await userEvent.click(box.getByRole("button", { name: "Save" }));

    expect(await box.findByRole("alert")).toHaveTextContent("Project not found");
    expect(box.getByRole("radio", { name: /Driftwood/ })).toBeChecked();
  });

  it("picks a piece added from the box, without saving the box or asking which project", async () => {
    const added = createMockSharedPiece({ id: "new", name: "Platinum" });
    createFabric.mockResolvedValue({
      success: true,
      fabric: createMockFabric({ id: "new", name: "Platinum" }),
    });
    card();
    const box = await open("Choose fabric for Sugar Skull", "Fabric for Sugar Skull");

    await userEvent.click(box.getByRole("button", { name: "+ Add fabric" }));
    const form = within(await screen.findByRole("dialog", { name: "Add Fabric" }));
    expect(form.queryByText("Linked Project")).not.toBeInTheDocument();
    getFabricForSharedProjects.mockResolvedValue({
      success: true,
      pieces: [SPARE, added],
      fabricBrands: [],
    });
    await userEvent.type(form.getByLabelText(/Name/), "Platinum");
    await userEvent.click(form.getByRole("button", { name: "Add Fabric" }));

    expect(await box.findByRole("radio", { name: /Platinum/ })).toBeChecked();
    expect(saveSharedFabric).not.toHaveBeenCalled();
  });
});

it("still saves for the project it opened on when the page refreshes under the box", async () => {
  const { rerender } = card();
  const box = await open("Choose fabric for Sugar Skull", "Fabric for Sugar Skull");

  rerender(cardOf({}));
  await userEvent.click(box.getByRole("radio", { name: /Driftwood/ }));
  await userEvent.click(box.getByRole("button", { name: "Save" }));

  expect(saveSharedFabric).toHaveBeenCalledWith("g1", { fabricId: "spare", putOn: ["p1"] });
});

describe("“Change” on a piece they share", () => {
  it("takes one project off and leaves the others on", async () => {
    const all = { ...SHARED, projects: [SKULL, MARIGOLDS, GUITAR] };
    getFabricForSharedProjects.mockResolvedValue({
      success: true,
      pieces: [all, SPARE],
      fabricBrands: [],
    });
    card({ p1: all, p2: all, p3: all });
    const box = await open("Change Antique White", "Change Antique White");

    expect(box.getByRole("radio", { name: /Antique White/ })).toBeChecked();
    for (const tick of box.getAllByRole("checkbox")) expect(tick).toBeChecked();
    await userEvent.click(box.getByRole("checkbox", { name: "Marigolds" }));
    await userEvent.click(box.getByRole("button", { name: "Save" }));

    expect(saveSharedFabric).toHaveBeenCalledWith("g1", {
      fabricId: "shared",
      putOn: ["p1", "p3"],
      takeOff: { fabricId: "shared", projectIds: ["p2"] },
    });
  });

  it("says a project that no longer shares stays on it, and offers no tick for it", async () => {
    const withCastle = { ...SHARED, projects: [SKULL, CASTLE] };
    card({ p1: withCastle });
    const box = await open("Change Antique White", "Change Antique White");

    expect(box.queryByRole("checkbox", { name: /Castle/ })).not.toBeInTheDocument();
    expect(
      box.getByText(
        "Castle is on this piece too, but doesn't share supplies now. To take it off, change the fabric on its Supplies tab.",
      ),
    ).toBeVisible();
  });
});
