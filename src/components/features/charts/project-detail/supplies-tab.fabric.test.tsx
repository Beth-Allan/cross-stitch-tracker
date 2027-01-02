/**
 * The Supplies tab's fabric picker attaches the piece it shows — Beth's ruling D-30. Before it,
 * picking only changed the figures on screen and the choice was gone on reload, while the same
 * picker on the new-chart screen did attach.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { NO_PARTS } from "@/__tests__/mocks";
import { act, render, screen, userEvent } from "@/__tests__/test-utils";
import { SuppliesTab } from "./supplies-tab";
import type { ProjectDetailProps } from "./types";
import type { FabricOption } from "@/components/features/supply-table";
import type { ProjectThreadWithThread } from "@/types/supply";
import {
  createMockProjectThread,
  createMockSupplyBrand,
  createMockThread,
  createMockThreadLine,
} from "@/__tests__/mocks/factories";

vi.mock("@/components/features/charts/form-primitives/searchable-select", () => ({
  SearchableSelect: ({
    options,
    value,
    onChange,
  }: {
    options: { value: string; label: string }[];
    value: string | null;
    onChange: (value: string | null) => void;
  }) => (
    <select
      data-testid="fabric-select"
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value || null)}
    >
      <option value="">none</option>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  ),
}));

vi.mock("@/lib/actions/pattern-dive-actions", () => ({
  assignFabricToProject: vi.fn(() => Promise.resolve({ success: true })),
  unassignFabricFromProject: vi.fn(() => Promise.resolve({ success: true })),
}));

vi.mock("@/lib/actions/chart-actions", () => ({
  updateProjectSettings: vi.fn(() => Promise.resolve({ success: true })),
}));

vi.mock("@/lib/actions/shared-supply-actions", () => ({}));
vi.mock("@/lib/actions/supply-actions", () => ({
  updateProjectSupplyQuantity: vi.fn(() => Promise.resolve({ success: true })),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const fabricOptions = [
  { value: "fab-28", label: "28ct Cashel Linen", count: 28 },
  { value: "fab-18", label: "18ct Aida", count: 18 },
];
const design = { name: "Guitar", stitchesWide: 62, stitchesHigh: 50 };

const baseProject: NonNullable<ProjectDetailProps["chart"]["project"]> = {
  id: "proj-1",
  userId: "user-1",
  status: "IN_PROGRESS",
  startDate: null,
  finishDate: null,
  ffoDate: null,
  startingStitches: 0,
  stitchesCompleted: 0,
  strandCount: 2,
  overCount: 2,
  wastePercent: 20,
  storageLocation: null,
  stitchingApp: null,
  plannedFabricCount: null,
  ...NO_PARTS,
  fabric: null,
};

const linenOnProject = {
  ...baseProject,
  fabric: { id: "fab-28", name: "Cashel Linen", count: 28, brand: { name: "Zweigart" } },
};

function tab(
  project: typeof baseProject,
  threads: ProjectThreadWithThread[] = [],
  options: FabricOption[] = fabricOptions,
) {
  return (
    <SuppliesTab
      project={project}
      supplies={{ threads, beads: [], specialty: [] }}
      calculator={{ chartId: "chart-1", fabricOptions: options, design }}
    />
  );
}

function renderTab(project = baseProject, threads: ProjectThreadWithThread[] = []) {
  const { rerender } = render(tab(project, threads));
  return { rerenderWith: (saved: typeof baseProject) => rerender(tab(saved, threads)) };
}

/**
 * A save the test settles itself. In the app the revalidated page reaches the tab before the
 * action's transition ends, so a test must hand over the saved project before resolving.
 */
function heldSave() {
  let settle: (value: { success: true }) => void = () => {};
  const promise = new Promise<{ success: true }>((resolve) => {
    settle = resolve;
  });
  return { promise, settle: () => settle({ success: true }) };
}

const fabricCount = () => screen.getByText("COUNT").parentElement!;
const countChoice = () => screen.getByRole("combobox", { name: "Fabric count" });

describe("SuppliesTab — the calculator's fabric picker", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("picking a fabric attaches it to the project and works the figures at its count", async () => {
    const user = userEvent.setup();
    const { assignFabricToProject } = await import("@/lib/actions/pattern-dive-actions");
    const save = heldSave();
    vi.mocked(assignFabricToProject).mockReturnValueOnce(save.promise);
    const { rerenderWith } = renderTab();

    await user.selectOptions(screen.getByTestId("fabric-select"), "fab-28");

    expect(vi.mocked(assignFabricToProject)).toHaveBeenCalledWith("fab-28", "proj-1");
    expect(fabricCount()).toHaveTextContent("28");
    rerenderWith(linenOnProject);
    await act(save.settle);
    expect(screen.getByTestId("fabric-select")).toHaveValue("fab-28");
    expect(fabricCount()).toHaveTextContent("28");
  });

  it("clearing the fabric detaches it and puts the count back to the no-fabric default", async () => {
    const user = userEvent.setup();
    const { unassignFabricFromProject } = await import("@/lib/actions/pattern-dive-actions");
    const save = heldSave();
    vi.mocked(unassignFabricFromProject).mockReturnValueOnce(save.promise);
    const { rerenderWith } = renderTab(linenOnProject);
    expect(fabricCount()).toHaveTextContent("28");

    await user.selectOptions(screen.getByTestId("fabric-select"), "");

    expect(vi.mocked(unassignFabricFromProject)).toHaveBeenCalledWith("proj-1");
    expect(fabricCount()).toHaveTextContent("14");
    rerenderWith(baseProject);
    await act(save.settle);
    expect(screen.getByTestId("fabric-select")).toHaveValue("");
    expect(fabricCount()).toHaveTextContent("14");
  });

  it("picking a shared piece attaches it, and says the design's size on it", async () => {
    const user = userEvent.setup();
    const { assignFabricToProject } = await import("@/lib/actions/pattern-dive-actions");
    const save = heldSave();
    vi.mocked(assignFabricToProject).mockReturnValueOnce(save.promise);
    const shared = {
      value: "fab-shared",
      label: "Antique White",
      count: 28,
      sharedNote: "Shared piece · with Sugar Skull",
    };
    render(tab(baseProject, [], [shared, ...fabricOptions]));

    await user.selectOptions(screen.getByTestId("fabric-select"), "fab-shared");

    expect(vi.mocked(assignFabricToProject)).toHaveBeenCalledWith("fab-shared", "proj-1");
    expect(screen.getByText("Shared piece · with Sugar Skull")).toBeInTheDocument();
    expect(screen.getByText(/^Guitar would be 4\.5" x 3\.6" on it/)).toBeInTheDocument();
    await act(save.settle);
  });

  it("when attaching is refused, says why and goes back to what was saved", async () => {
    const user = userEvent.setup();
    const { assignFabricToProject } = await import("@/lib/actions/pattern-dive-actions");
    const { toast } = await import("sonner");
    vi.mocked(assignFabricToProject).mockResolvedValueOnce({
      success: false as const,
      error: "Fabric is already assigned to another project",
    });
    renderTab();

    await user.selectOptions(screen.getByTestId("fabric-select"), "fab-28");

    await vi.waitFor(() => {
      expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
        "Fabric is already assigned to another project",
      );
    });
    expect(screen.getByTestId("fabric-select")).toHaveValue("");
    expect(fabricCount()).toHaveTextContent("14");
  });

  it("when the save fails outright, says so and goes back to what was saved", async () => {
    const user = userEvent.setup();
    const { unassignFabricFromProject } = await import("@/lib/actions/pattern-dive-actions");
    const { toast } = await import("sonner");
    vi.mocked(unassignFabricFromProject).mockRejectedValueOnce(new Error("Network failure"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    renderTab(linenOnProject);

    await user.selectOptions(screen.getByTestId("fabric-select"), "");

    await vi.waitFor(() => {
      expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
        "Couldn't save the fabric. Please try again.",
      );
    });
    expect(screen.getByTestId("fabric-select")).toHaveValue("fab-28");
    expect(fabricCount()).toHaveTextContent("28");
  });
});

describe("SuppliesTab — the project's own count (D-79, D-113)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const calculatedThread: ProjectThreadWithThread = {
    ...createMockProjectThread({ id: "pt-1", stitchCount: 20000, quantityRequired: 13 }),
    thread: {
      ...createMockThread({ id: "thread-1", colorCode: "310" }),
      line: createMockThreadLine(),
      brand: createMockSupplyBrand({ name: "DMC" }),
    },
  };

  it("a count chosen with no fabric linked is saved as the project's own and is still there after a reload", async () => {
    const user = userEvent.setup();
    const { updateProjectSettings } = await import("@/lib/actions/chart-actions");
    const save = heldSave();
    vi.mocked(updateProjectSettings).mockReturnValueOnce(save.promise);
    const { rerenderWith } = renderTab();
    expect(countChoice()).toHaveValue("14");

    await user.selectOptions(countChoice(), "18");

    expect(vi.mocked(updateProjectSettings)).toHaveBeenCalledWith("chart-1", {
      plannedFabricCount: 18,
    });
    rerenderWith({ ...baseProject, plannedFabricCount: 18 });
    await act(save.settle);
    expect(countChoice()).toHaveValue("18");
  });

  it("opens at the project's own count when no fabric is linked", () => {
    renderTab({ ...baseProject, plannedFabricCount: 18 });

    expect(countChoice()).toHaveValue("18");
  });

  it("shows a linked fabric's count over the project's own, which cannot be changed while it is linked", () => {
    renderTab({ ...linenOnProject, plannedFabricCount: 18 });

    expect(fabricCount()).toHaveTextContent("28");
    expect(screen.queryByRole("combobox", { name: "Fabric count" })).not.toBeInTheDocument();
  });

  it("clearing the fabric brings the project's own count back", async () => {
    const user = userEvent.setup();
    const { unassignFabricFromProject } = await import("@/lib/actions/pattern-dive-actions");
    const save = heldSave();
    vi.mocked(unassignFabricFromProject).mockReturnValueOnce(save.promise);
    const { rerenderWith } = renderTab({ ...linenOnProject, plannedFabricCount: 18 });

    await user.selectOptions(screen.getByTestId("fabric-select"), "");

    expect(countChoice()).toHaveValue("18");
    rerenderWith({ ...baseProject, plannedFabricCount: 18 });
    await act(save.settle);
    expect(countChoice()).toHaveValue("18");
  });

  it("a count picked while the fabric is still coming off is saved, even the fabric's own", async () => {
    const user = userEvent.setup();
    const { unassignFabricFromProject } = await import("@/lib/actions/pattern-dive-actions");
    const { updateProjectSettings } = await import("@/lib/actions/chart-actions");
    const save = heldSave();
    vi.mocked(unassignFabricFromProject).mockReturnValueOnce(save.promise);
    renderTab({ ...linenOnProject, plannedFabricCount: 18 });

    await user.selectOptions(screen.getByTestId("fabric-select"), "");
    await user.selectOptions(countChoice(), "28");

    expect(vi.mocked(updateProjectSettings)).toHaveBeenCalledWith("chart-1", {
      plannedFabricCount: 28,
    });
  });

  it("a setting changed while the fabric is still coming off saves no count she did not choose", async () => {
    const user = userEvent.setup();
    const { unassignFabricFromProject } = await import("@/lib/actions/pattern-dive-actions");
    const { updateProjectSettings } = await import("@/lib/actions/chart-actions");
    const save = heldSave();
    vi.mocked(unassignFabricFromProject).mockReturnValueOnce(save.promise);
    renderTab(linenOnProject);

    await user.selectOptions(screen.getByTestId("fabric-select"), "");
    await user.click(screen.getByRole("button", { name: "Stitch over 1 thread" }));

    expect(vi.mocked(updateProjectSettings)).toHaveBeenCalledWith("chart-1", { overCount: 1 });
  });

  it("a refused count save says so and goes back to the saved count", async () => {
    const user = userEvent.setup();
    const { updateProjectSettings } = await import("@/lib/actions/chart-actions");
    const { toast } = await import("sonner");
    vi.mocked(updateProjectSettings).mockResolvedValueOnce({
      success: false as const,
      error: "DB error",
    });
    renderTab({ ...baseProject, plannedFabricCount: 18 });

    await user.selectOptions(countChoice(), "22");

    await vi.waitFor(() => {
      expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
        "Couldn't save settings. Please try again.",
      );
    });
    expect(countChoice()).toHaveValue("18");
  });

  it("sends no per-line saves of its own when the count changes: the server reworks the saved needs", async () => {
    const user = userEvent.setup();
    const { updateProjectSupplyQuantity } = await import("@/lib/actions/supply-actions");
    renderTab(baseProject, [calculatedThread]);

    await user.selectOptions(countChoice(), "18");

    const { updateProjectSettings } = await import("@/lib/actions/chart-actions");
    expect(vi.mocked(updateProjectSettings)).toHaveBeenCalledOnce();
    expect(vi.mocked(updateProjectSupplyQuantity)).not.toHaveBeenCalled();
  });
});
