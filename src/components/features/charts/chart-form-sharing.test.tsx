import { beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import { createMockChartWithRelations } from "@/__tests__/mocks";
import { render, screen, userEvent, waitFor, within } from "@/__tests__/test-utils";
import { ChartMergedForm } from "./chart-merged-form";
import { DRAFT_KEY } from "./use-draft-persistence";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const mockCreateChart = vi.fn();
const mockUpdateChart = vi.fn();
vi.mock("@/lib/actions/chart-actions", () => ({
  createChart: (...args: unknown[]) => mockCreateChart(...args),
  updateChart: (...args: unknown[]) => mockUpdateChart(...args),
  createChartWithSupplies: vi.fn(),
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
    { id: "trio", name: "Day of the Dead Trio", holds: "Sugar Skull" },
    { id: "smalls", name: "Woodland Smalls", holds: "4 projects" },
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
