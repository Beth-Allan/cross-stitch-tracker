/**
 * The adapter must be the same object across re-renders. It holds the supply search's list, so one
 * rebuilt on every render downloads the whole list each time; supplies-tab.test.tsx covers
 * rendering and data and cannot see that. A rebuilt adapter leaves the same DOM behind, so these
 * tests count constructions rather than only comparing nodes.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { NO_PARTS } from "@/__tests__/mocks";
import { render, screen, userEvent } from "@/__tests__/test-utils";
import { SuppliesTab } from "./supplies-tab";
import type { ProjectDetailProps } from "./types";
import {
  createMockSupplyBrand,
  createMockThread,
  createMockThreadLine,
  createMockProjectThread,
} from "@/__tests__/mocks/factories";
import type { ProjectThreadWithThread } from "@/types/supply";

const { adapterConstructed } = vi.hoisted(() => ({ adapterConstructed: vi.fn() }));

vi.mock("@/components/features/supply-table/server-action-adapter", async (importOriginal) => {
  const original =
    await importOriginal<
      typeof import("@/components/features/supply-table/server-action-adapter")
    >();
  return {
    ...original,
    ServerActionAdapter: new Proxy(original.ServerActionAdapter, {
      construct(target, args) {
        adapterConstructed();
        return Reflect.construct(target, args);
      },
    }),
  };
});

vi.mock("@/lib/actions/shared-supply-actions", () => ({}));
vi.mock("@/lib/actions/supply-actions", () => ({
  addThreadToProject: vi.fn(() => Promise.resolve({ success: true, record: { id: "new-1" } })),
  addBeadToProject: vi.fn(() => Promise.resolve({ success: true, record: { id: "new-2" } })),
  addSpecialtyToProject: vi.fn(() => Promise.resolve({ success: true, record: { id: "new-3" } })),
  updateProjectSupplyQuantity: vi.fn(() => Promise.resolve({ success: true })),
  removeProjectThread: vi.fn(() => Promise.resolve({ success: true })),
  removeProjectBead: vi.fn(() => Promise.resolve({ success: true })),
  removeProjectSpecialty: vi.fn(() => Promise.resolve({ success: true })),
  createAndAddThread: vi.fn(() => Promise.resolve({ success: true })),
  createAndAddBead: vi.fn(() => Promise.resolve({ success: true })),
  createAndAddSpecialty: vi.fn(() => Promise.resolve({ success: true })),
}));

vi.mock("next/navigation", () => {
  // Next hands every render the same router; a new one each time would rebuild the adapter itself
  const router = {
    refresh: vi.fn(),
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn(),
  };
  return { useRouter: () => router };
});

vi.mock("@/lib/actions/chart-actions", () => ({
  updateProjectSettings: vi.fn(() => Promise.resolve({ success: true })),
}));

vi.mock("@/lib/actions/pattern-dive-actions", () => ({
  assignFabricToProject: vi.fn(() => Promise.resolve({ success: true })),
  unassignFabricFromProject: vi.fn(() => Promise.resolve({ success: true })),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const mockBrand = createMockSupplyBrand({ id: "brand-1", name: "DMC" });

function makeThread(overrides?: Partial<ProjectThreadWithThread>): ProjectThreadWithThread {
  return {
    ...createMockProjectThread({
      id: overrides?.id ?? "pt-1",
      threadId: "thread-1",
      stitchCount: 500,
      quantityRequired: 2,
      quantityAcquired: 1,
      isNeedOverridden: false,
    }),
    thread: {
      line: createMockThreadLine(),
      ...createMockThread({
        id: "thread-1",
        colorCode: "310",
        colorName: "Black",
        hexColor: "#000000",
      }),
      brand: mockBrand,
    },
    ...overrides,
  };
}

const defaultProject: NonNullable<ProjectDetailProps["chart"]["project"]> = {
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

describe("SuppliesTab — calcParams error rollback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rolls back calcParams and shows toast.error when updateProjectSettings returns failure", async () => {
    const user = userEvent.setup();
    const { updateProjectSettings } = await import("@/lib/actions/chart-actions");
    const { toast } = await import("sonner");

    vi.mocked(updateProjectSettings).mockResolvedValueOnce({
      success: false as const,
      error: "DB error",
    });

    render(
      <SuppliesTab
        project={defaultProject}
        supplies={{ threads: [makeThread()], beads: [], specialty: [] }}
        calculator={{
          chartId: "chart-1",
          fabricOptions: [],
          design: { name: "Test Chart", stitchesWide: 100, stitchesHigh: 100 },
        }}
      />,
    );

    const over1Button = screen.getByRole("button", { name: "Stitch over 1 thread" });
    const over2Button = screen.getByRole("button", { name: "Stitch over 2 threads" });
    expect(over2Button).toHaveAttribute("aria-pressed", "true");
    expect(over1Button).toHaveAttribute("aria-pressed", "false");

    await user.click(over1Button);

    await vi.waitFor(() => {
      expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
        "Couldn't save settings. Please try again.",
      );
    });

    await vi.waitFor(() => {
      expect(screen.getByRole("button", { name: "Stitch over 2 threads" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    });
  });

  it("rolls back calcParams and shows toast.error when updateProjectSettings throws", async () => {
    const user = userEvent.setup();
    const { updateProjectSettings } = await import("@/lib/actions/chart-actions");
    const { toast } = await import("sonner");

    vi.mocked(updateProjectSettings).mockRejectedValueOnce(new Error("Network failure"));

    render(
      <SuppliesTab
        project={defaultProject}
        supplies={{ threads: [makeThread()], beads: [], specialty: [] }}
        calculator={{
          chartId: "chart-1",
          fabricOptions: [],
          design: { name: "Test Chart", stitchesWide: 100, stitchesHigh: 100 },
        }}
      />,
    );

    const over1Button = screen.getByRole("button", { name: "Stitch over 1 thread" });

    await user.click(over1Button);

    await vi.waitFor(() => {
      expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
        "Couldn't save settings. Please try again.",
      );
    });

    await vi.waitFor(() => {
      expect(screen.getByRole("button", { name: "Stitch over 2 threads" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    });
  });
});

describe("SuppliesTab — adapter identity", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GAP-2: adapter identity is stable across re-renders", () => {
    it("sort toggle re-render does not create a new ServerActionAdapter instance", async () => {
      const user = userEvent.setup();
      render(
        <SuppliesTab
          project={defaultProject}
          supplies={{ threads: [makeThread()], beads: [], specialty: [] }}
        />,
      );
      const addRowBefore = screen.getByTestId("supply-table-add-row");
      const constructedOnMount = adapterConstructed.mock.calls.length;

      await user.click(screen.getByRole("button", { name: "A-Z" }));
      await user.click(screen.getByRole("button", { name: "Added" }));

      expect(adapterConstructed).toHaveBeenCalledTimes(constructedOnMount);
      // The same node, so the table did not remount either
      expect(screen.getByTestId("supply-table-add-row")).toBe(addRowBefore);
    });

    it("adapter is instantiated exactly once on initial render (not on re-renders)", async () => {
      const user = userEvent.setup();
      render(
        <SuppliesTab
          project={defaultProject}
          supplies={{ threads: [makeThread()], beads: [], specialty: [] }}
        />,
      );
      const addRowNode = screen.getByTestId("supply-table-add-row");
      expect(adapterConstructed).toHaveBeenCalledTimes(1);

      await user.click(screen.getByRole("button", { name: "A-Z" }));
      await user.click(screen.getByRole("button", { name: "Added" }));
      await user.click(screen.getByRole("button", { name: "A-Z" }));

      expect(adapterConstructed).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId("supply-table-add-row")).toBe(addRowNode);
    });
  });
});
