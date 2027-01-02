import { beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import {
  createMockChartWithRelations,
  createMockFabric,
  createMockFabricBrand,
  DMC_LINE,
} from "@/__tests__/mocks";
import { render, screen, userEvent, waitFor, within } from "@/__tests__/test-utils";
import { ChartMergedForm } from "./chart-merged-form";
import { DRAFT_KEY } from "./use-draft-persistence";
import type { SharedPiece } from "@/types/shared-projects";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const mockCreateChart = vi.fn();
const mockUpdateChart = vi.fn();
const mockCreateChartWithSupplies = vi.fn();
vi.mock("@/lib/actions/chart-actions", () => ({
  createChart: (...args: unknown[]) => mockCreateChart(...args),
  updateChart: (...args: unknown[]) => mockUpdateChart(...args),
  createChartWithSupplies: (...args: unknown[]) => mockCreateChartWithSupplies(...args),
}));
vi.mock("@/lib/actions/supply-actions", () => ({
  getSupplyBrands: vi.fn().mockResolvedValue([]),
  createThread: vi.fn(),
  createBead: vi.fn(),
  createSpecialtyItem: vi.fn(),
}));
vi.mock("@/lib/actions/designer-actions", () => ({ createDesigner: vi.fn() }));
vi.mock("@/lib/actions/genre-actions", () => ({ createGenre: vi.fn() }));
vi.mock("@/lib/actions/storage-location-actions", () => ({ createStorageLocation: vi.fn() }));
vi.mock("@/lib/actions/stitching-app-actions", () => ({ createStitchingApp: vi.fn() }));
vi.mock("@/lib/actions/series-actions", () => ({ createSeries: vi.fn() }));
vi.mock("@/lib/actions/storage/upload-actions", () => ({
  getPresignedUploadUrl: vi.fn(),
  getPresignedDownloadUrl: vi.fn(),
}));

const KIT_NOTE = "A kit cannot share: it comes with its own supplies.";
const KIT_REFUSAL = "A kit comes with its own supplies, so it can't share";

const props = {
  designers: [],
  genres: [],
  series: [],
  storageLocations: [],
  stitchingApps: [],
  unassignedFabrics: [],
  sharedProjects: [
    { id: "trio", name: "Day of the Dead Trio", holds: "Sugar Skull", pieces: [] as SharedPiece[] },
    { id: "smalls", name: "Woodland Smalls", holds: "4 projects", pieces: [] as SharedPiece[] },
  ],
};

const box = () => screen.getByRole("combobox", { name: "Shares supplies with" });
const nameBox = () => screen.queryByRole("textbox", { name: "Name for them together" });

async function filledIn(name = "Marigolds") {
  const user = userEvent.setup();
  render(<ChartMergedForm {...props} />);
  await user.type(screen.getByLabelText(/chart name/i), name);
  await user.type(screen.getByLabelText(/total stitch count/i), "10000");
  return user;
}

async function pick(user: ReturnType<typeof userEvent.setup>, option: RegExp | string) {
  await user.click(box());
  await user.click(await screen.findByRole("option", { name: option }));
}

const create = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole("button", { name: "Create" }));

const sent = () => mockCreateChart.mock.calls[0][0].sharesWith;

describe("Shares supplies with, on the Add Chart form", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mockCreateChart.mockResolvedValue({ success: true, chartId: "new-id" });
  });

  it("starts on its own, and sends the chart sharing with nothing", async () => {
    const user = await filledIn();

    expect(box()).toHaveTextContent("On its own");
    expect(
      screen.getByText(
        "Every chart starts on its own. The list offers the shared projects you already have, and a way to start new ones.",
      ),
    ).toBeInTheDocument();
    expect(nameBox()).not.toBeInTheDocument();

    await create(user);
    await waitFor(() => expect(mockCreateChart).toHaveBeenCalledTimes(1));
    expect(sent()).toBeNull();
  });

  it("offers each lot with what it holds, then a way to start new ones", async () => {
    const user = await filledIn();
    await user.click(box());

    const list = within(await screen.findByRole("listbox"));
    expect(list.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "On its own",
      "Day of the Dead Trio · Sugar Skull",
      "Woodland Smalls · 4 projects",
      "New shared projects…",
    ]);
  });

  it("joins the ones picked by name, and says what its Supplies tab will list", async () => {
    const user = await filledIn();
    await pick(user, /Day of the Dead Trio/);

    expect(box()).toHaveTextContent("Day of the Dead Trio");
    expect(box()).toHaveAccessibleDescription(
      expect.stringContaining(
        "Marigolds' Supplies tab will list every colour on Day of the Dead Trio's list, none ticked yet. Tick the ones it uses.",
      ),
    );

    await create(user);
    await waitFor(() => expect(mockCreateChart).toHaveBeenCalledTimes(1));
    expect(sent()).toEqual({ kind: "existing", id: "trio" });
  });

  it("asks for a name for new ones and says what Create will do", async () => {
    const user = await filledIn("Sugar Skull");
    await pick(user, "New shared projects…");
    await user.type(nameBox()!, "Halloween Pair");

    expect(
      screen.getByText(
        "You type the name. Nothing is shared yet: Create saves Sugar Skull and starts Halloween Pair with it as the first project. The others pick this name when you add them, and the colours are added once, on the shared page.",
      ),
    ).toBeInTheDocument();

    await create(user);
    await waitFor(() => expect(mockCreateChart).toHaveBeenCalledTimes(1));
    expect(sent()).toEqual({ kind: "new", name: "Halloween Pair" });
  });

  it("refuses a blank name at its box, and takes the refusal down once she types", async () => {
    const user = await filledIn();
    await pick(user, "New shared projects…");
    await create(user);

    expect(await screen.findByText("Give them a name")).toBeInTheDocument();
    expect(mockCreateChart).not.toHaveBeenCalled();

    await user.type(nameBox()!, "T");
    expect(screen.queryByText("Give them a name")).not.toBeInTheDocument();
  });

  it("keeps the box on a kit, with the sentence beside it, and refuses to save it sharing", async () => {
    const user = await filledIn("Autumn Wreath Kit");
    expect(screen.getByText(KIT_NOTE)).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Kit" }));
    expect(box()).toBeInTheDocument();
    expect(screen.getByText(KIT_NOTE)).toBeInTheDocument();

    await pick(user, /Woodland Smalls/);
    await create(user);
    expect(await screen.findByText(KIT_REFUSAL)).toBeInTheDocument();
    expect(mockCreateChart).not.toHaveBeenCalled();

    await user.click(screen.getByRole("checkbox", { name: "Kit" }));
    expect(screen.queryByText(KIT_REFUSAL)).not.toBeInTheDocument();
    await create(user);
    await waitFor(() => expect(mockCreateChart).toHaveBeenCalledTimes(1));
  });

  it("comes back with a restored draft", async () => {
    localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({
        version: 2,
        form: { name: "Marigolds", sharesWith: { kind: "existing", id: "smalls" } },
        supplies: [],
      }),
    );
    render(<ChartMergedForm {...props} />);

    await waitFor(() => expect(box()).toHaveTextContent("Woodland Smalls"));
  });

  it("says so when the shared projects a draft was to join have gone", async () => {
    const warning = vi.spyOn(toast, "warning");
    localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({
        version: 2,
        form: { name: "Marigolds", sharesWith: { kind: "existing", id: "gone" } },
        supplies: [],
      }),
    );
    render(<ChartMergedForm {...props} />);

    await waitFor(() =>
      expect(warning).toHaveBeenCalledWith(expect.stringContaining("shared projects")),
    );
    expect(box()).toHaveTextContent("On its own");
  });

  it("is not on the edit form, which sends nothing about sharing", async () => {
    mockUpdateChart.mockResolvedValue({ success: true });
    const user = userEvent.setup();
    render(
      <ChartMergedForm
        {...props}
        mode="edit"
        initialData={createMockChartWithRelations({ id: "c1", name: "Sampler", stitchCount: 100 })}
      />,
    );

    expect(screen.queryByText("Shares supplies with")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /save changes/i }));
    await waitFor(() => expect(mockUpdateChart).toHaveBeenCalledTimes(1));
    expect(mockUpdateChart.mock.calls[0][1]).not.toHaveProperty("sharesWith");
  });
});

describe("the fabric picker on the Add Chart form, for a chart that shares", () => {
  const onPiece = (name: string) => ({
    id: name,
    name,
    stitchesWide: 64,
    stitchesHigh: 50,
    overCount: 2,
  });
  const linen: SharedPiece = {
    id: "linen",
    name: "Antique White",
    brand: "Sample Brand",
    count: 18,
    type: "Evenweave",
    shortestEdgeInches: 18,
    longestEdgeInches: 27,
    projects: [onPiece("Sugar Skull"), onPiece("Guitar")],
  };
  const aida: SharedPiece = {
    ...linen,
    id: "aida",
    name: "White Aida",
    type: "Aida",
    projects: [onPiece("Little Fox")],
  };
  const spare = {
    ...createMockFabric({ id: "spare", name: "Roomy Linen", count: 28, type: "Linen" }),
    brand: createMockFabricBrand({ name: "Zweigart" }),
  };
  const sharing = {
    ...props,
    unassignedFabrics: [spare],
    sharedProjects: [
      { ...props.sharedProjects[0], pieces: [linen] },
      { ...props.sharedProjects[1], pieces: [aida] },
    ],
  };
  const ON_LINEN = 'Shared piece · 18" x 27" · with Sugar Skull and Guitar';
  const LINEN = "Antique White - 18ct Evenweave (Sample Brand)";
  const SPARE = "Roomy Linen - 28ct Linen (Zweigart)";

  const thread = {
    id: "row-1",
    supplyId: "t-310",
    type: "THREAD",
    code: "310",
    name: "Black",
    brandName: "DMC",
    hexColor: "#000000",
    stitchCount: 20_000,
    need: 10,
    have: 0,
    isNeedOverridden: false,
    line: DMC_LINE,
  };

  function draft(form: object, supplies: object[] = []) {
    localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({
        version: 2,
        form: { name: "Marigolds", stitchesWide: 90, stitchesHigh: 72, ...form },
        supplies,
        calcParams: { fabricCount: 18, strandCount: 2, overCount: 1, wastePercent: 20 },
      }),
    );
  }
  const TRIO = { kind: "existing", id: "trio" };

  async function opened() {
    const user = userEvent.setup();
    render(<ChartMergedForm {...sharing} />);
    await waitFor(() => expect(screen.getByLabelText(/chart name/i)).toHaveValue("Marigolds"));
    return user;
  }
  const calculator = () => within(screen.getByRole("group", { name: "Skein calculator settings" }));
  const picker = () => calculator().getAllByRole("combobox")[0];
  const toSupplies = (user: ReturnType<typeof userEvent.setup>) =>
    user.click(screen.getByRole("button", { name: /add supplies/i }));
  const offered = async () =>
    (await screen.findAllByRole("option"))
      .map((option) => option.textContent)
      .filter((text) => /ct /.test(text ?? ""));

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mockCreateChart.mockResolvedValue({ success: true, chartId: "new-id" });
    mockCreateChartWithSupplies.mockResolvedValue({ success: true, chartId: "new-id" });
  });

  it("offers the piece its shared projects are on first, then the spare ones", async () => {
    draft({ sharesWith: TRIO });
    const user = await opened();
    await toSupplies(user);
    await user.click(picker());

    expect(await offered()).toEqual([`${LINEN}${ON_LINEN}`, SPARE]);
  });

  it.each([
    ["on its own", null],
    ["starting new shared projects", { kind: "new", name: "Pair" }],
  ])("offers only the spare ones to a chart %s", async (_which, sharesWith) => {
    draft({ sharesWith });
    const user = await opened();
    await toSupplies(user);
    await user.click(picker());

    expect(await offered()).toEqual([SPARE]);
  });

  it("finds a shared piece by a project on it, says the design's size on it, and saves it", async () => {
    draft({ sharesWith: TRIO });
    const user = await opened();
    await toSupplies(user);
    await user.click(picker());
    await user.type(await screen.findByPlaceholderText("Search..."), "guitar");
    await user.click(await screen.findByRole("option", { name: /Antique White/ }));

    expect(picker()).toHaveTextContent(LINEN);
    expect(calculator().getByText(ON_LINEN)).toBeInTheDocument();
    expect(
      calculator().getByText(
        `Marigolds would be 5.0" x 4.0" on it, with no margin added. The app doesn't check a shared piece for fit.`,
      ),
    ).toBeInTheDocument();

    await create(user);
    await waitFor(() => expect(mockCreateChart).toHaveBeenCalledTimes(1));
    expect(mockCreateChart.mock.calls[0][0]).toMatchObject({
      project: { fabricId: "linen" },
      sharesWith: TRIO,
    });
  });

  it("comes back picked with a restored draft", async () => {
    const warning = vi.spyOn(toast, "warning");
    draft({ sharesWith: TRIO, fabricId: "linen" });
    const user = await opened();
    await toSupplies(user);

    expect(picker()).toHaveTextContent(LINEN);
    expect(warning).not.toHaveBeenCalled();
  });

  it("does not come back with a draft that shares with others", async () => {
    const warning = vi.spyOn(toast, "warning");
    draft({ sharesWith: { kind: "existing", id: "smalls" }, fabricId: "linen" });
    const user = await opened();
    await toSupplies(user);

    expect(picker()).toHaveTextContent("Select fabric...");
    expect(warning).toHaveBeenCalledWith(expect.stringContaining("fabric no longer available"));
  });

  it("is unpicked when she changes what the chart shares with, and the figures with it", async () => {
    const info = vi.spyOn(toast, "info");
    draft({ sharesWith: TRIO, fabricId: "linen" }, [thread]);
    const user = await opened();
    await pick(user, "On its own");

    expect(info).toHaveBeenCalledWith(
      "Antique White is no longer picked: this chart doesn't share with the projects on it now.",
    );
    await create(user);
    await waitFor(() => expect(mockCreateChartWithSupplies).toHaveBeenCalledTimes(1));
    const [form, supplies] = mockCreateChartWithSupplies.mock.calls[0];
    expect(form.project.fabricId).toBeNull();
    // 20,000 stitches, 2 strands over 1 at 20% waste: 10 skeins on 18 count, 13 on the default 14
    expect(supplies.threads).toMatchObject([{ stitchCount: 20_000, need: 13 }]);
  });

  it("leaves a spare piece picked when she changes what the chart shares with", async () => {
    draft({ sharesWith: TRIO, fabricId: "spare" });
    const user = await opened();
    await pick(user, "On its own");
    await toSupplies(user);

    expect(picker()).toHaveTextContent(SPARE);
  });
});
