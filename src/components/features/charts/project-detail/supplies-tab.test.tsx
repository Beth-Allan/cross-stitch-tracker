import { beforeEach, describe, it, expect, vi } from "vitest";
import { NO_PARTS, createMockPart } from "@/__tests__/mocks";
import { act, render, screen, waitFor, within, userEvent } from "@/__tests__/test-utils";
import { calculateSkeins } from "@/lib/utils/skein-calculator";
import { DEFAULT_CALC_PARAMS } from "@/components/features/supply-table/types";
import {
  removeProjectBead,
  removeProjectSpecialty,
  removeProjectThread,
} from "@/lib/actions/supply-actions";
import { SuppliesTab } from "./supplies-tab";
import type { PartData } from "@/types/chart";
import type { ProjectDetailProps } from "./types";
import type {
  ProjectThreadWithThread,
  ProjectBeadWithBead,
  ProjectSpecialtyWithItem,
} from "@/types/supply";
import {
  createMockSupplyBrand,
  createMockThread,
  createMockThreadLine,
  createMockBead,
  createMockSpecialtyItem,
  createMockProjectThread,
  createMockProjectBead,
  createMockProjectSpecialty,
} from "@/__tests__/mocks/factories";

vi.mock("@/lib/actions/shared-supply-actions", () => ({}));
// Mock server actions used by ServerActionAdapter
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

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: vi.fn(),
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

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
    warning: vi.fn(),
  },
}));

vi.mock("@/components/features/charts/form-primitives/calculator-card", () => ({
  CalculatorCard: ({
    calcParams,
    fabricOptions,
  }: {
    calcParams: {
      strandCount: number;
      overCount: number;
      wastePercent: number;
      fabricCount: number;
    };
    fabricOptions: Array<{ value: string; label: string; count: number }>;
  }) => (
    <div data-testid="calculator-card">
      <span>Skein Calculator</span>
      <span data-testid="calc-strands">{calcParams.strandCount}</span>
      <span data-testid="calc-over">{calcParams.overCount}</span>
      <span data-testid="calc-waste">{calcParams.wastePercent}</span>
      <span data-testid="calc-fabric-count">{calcParams.fabricCount}</span>
      <span data-testid="calc-fabric-options">{fabricOptions.length}</span>
    </div>
  ),
}));

const mockBrand = createMockSupplyBrand({ id: "brand-1", name: "DMC" });

function makeThread(overrides?: Partial<ProjectThreadWithThread>): ProjectThreadWithThread {
  return {
    ...createMockProjectThread({
      id: overrides?.id ?? "pt-1",
      threadId: "thread-1",
      stitchCount: overrides?.stitchCount ?? 500,
      quantityRequired: overrides?.quantityRequired ?? 2,
      quantityAcquired: overrides?.quantityAcquired ?? 1,
      isNeedOverridden: overrides?.isNeedOverridden ?? false,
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

function makeBead(overrides?: Partial<ProjectBeadWithBead>): ProjectBeadWithBead {
  return {
    ...createMockProjectBead({
      id: overrides?.id ?? "pb-1",
      beadId: "bead-1",
      quantityRequired: overrides?.quantityRequired ?? 3,
      quantityAcquired: overrides?.quantityAcquired ?? 1,
    }),
    bead: {
      ...createMockBead({
        id: "bead-1",
        productCode: "00123",
        colorName: "Red",
        hexColor: "#FF0000",
      }),
      brand: mockBrand,
    },
    ...overrides,
  };
}

function makeSpecialty(overrides?: Partial<ProjectSpecialtyWithItem>): ProjectSpecialtyWithItem {
  return {
    ...createMockProjectSpecialty({
      id: overrides?.id ?? "ps-1",
      specialtyItemId: "specialty-1",
      quantityRequired: overrides?.quantityRequired ?? 1,
      quantityAcquired: overrides?.quantityAcquired ?? 0,
    }),
    specialtyItem: {
      ...createMockSpecialtyItem({
        id: "specialty-1",
        productCode: "K001",
        colorName: "Gold Braid",
        description: "Metallic braid",
        hexColor: "#FFD700",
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

describe("SuppliesTab", () => {
  describe("renders SupplyTable with transformed data", () => {
    it("renders the unified supply table when supplies are provided", () => {
      render(
        <SuppliesTab
          project={defaultProject}
          supplies={{ threads: [makeThread()], beads: [], specialty: [] }}
        />,
      );
      // The SupplyTable renders section dividers with labels
      // "Thread" appears in both section divider and type toggle, so use getAllByText
      expect(screen.getAllByText("Thread").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("Beads").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("Specialty").length).toBeGreaterThanOrEqual(1);
    });

    it("renders empty state when no supplies exist", () => {
      render(
        <SuppliesTab
          project={defaultProject}
          supplies={{ threads: [], beads: [], specialty: [] }}
        />,
      );
      expect(screen.getByText("No supplies added yet")).toBeInTheDocument();
    });
  });

  describe("calcParams derivation", () => {
    it("derives fabricCount from project.fabric.count when fabric is linked", () => {
      const projectWithFabric = {
        ...defaultProject,
        fabric: { id: "fab-1", name: "Aida", count: 18, brand: { name: "Zweigart" } },
      };
      render(
        <SuppliesTab
          project={projectWithFabric}
          supplies={{ threads: [makeThread()], beads: [], specialty: [] }}
        />,
      );
      // Component should render without error -- fabricCount=18 used internally
      expect(screen.getByTestId("supply-table-add-row")).toBeInTheDocument();
    });

    it("uses default fabricCount=14 when project.fabric is null", () => {
      render(
        <SuppliesTab
          project={{ ...defaultProject, fabric: null }}
          supplies={{ threads: [makeThread()], beads: [], specialty: [] }}
        />,
      );
      // Component renders with default -- no crash
      expect(screen.getByTestId("supply-table-add-row")).toBeInTheDocument();
    });

    it("passes strandCount, overCount, wastePercent from project", () => {
      const customProject = {
        ...defaultProject,
        strandCount: 3,
        overCount: 1 as const,
        wastePercent: 30,
      };
      render(
        <SuppliesTab
          project={customProject}
          supplies={{ threads: [makeThread()], beads: [], specialty: [] }}
        />,
      );
      // Renders correctly with custom calcParams
      expect(screen.getByTestId("supply-table-add-row")).toBeInTheDocument();
    });
  });

  describe("data transformation", () => {
    it("transforms ProjectThreadWithThread to SupplyRow (colorCode -> code)", () => {
      render(
        <SuppliesTab
          project={defaultProject}
          supplies={{ threads: [makeThread()], beads: [], specialty: [] }}
        />,
      );
      // Thread code "310" should appear in the table
      expect(screen.getByText("310")).toBeInTheDocument();
      // Thread name "Black" should appear
      expect(screen.getByText("Black")).toBeInTheDocument();
    });

    it("shows a thread's unknown need as Unknown, never 0 or 1", () => {
      render(
        <SuppliesTab
          project={defaultProject}
          supplies={{ threads: [makeThread({ quantityRequired: null })], beads: [], specialty: [] }}
        />,
      );

      expect(screen.getByRole("button", { name: "Need for 310" })).toHaveTextContent("Unknown");
    });

    it("works a new stitch count out from the thread's own line", async () => {
      const user = userEvent.setup();
      const { updateProjectSupplyQuantity } = await import("@/lib/actions/supply-actions");
      const usedWhole10m = makeThread({
        thread: {
          ...createMockThread({ id: "thread-1", colorCode: "310", colorName: "Gold" }),
          brand: mockBrand,
          line: createMockThreadLine({
            skeinLengthMm: 10000,
            strandStructure: "USED_WHOLE",
            cutLengthInches: 15,
          }),
        },
      });
      render(
        <SuppliesTab
          project={{ ...defaultProject, overCount: 1 }}
          supplies={{ threads: [usedWhole10m], beads: [], specialty: [] }}
        />,
      );

      await user.click(screen.getByRole("button", { name: "Stitches for 310" }));
      const input = screen.getByRole("spinbutton", { name: "Stitches for 310" });
      await user.clear(input);
      await user.type(input, "5000{Enter}");

      // ceil(5000 * 6 * 1.2 / (14 * 315)) = 9 -- the project's 2 strands would have said 3
      expect(vi.mocked(updateProjectSupplyQuantity)).toHaveBeenCalledWith("pt-1", "thread", {
        stitchCount: 5000,
        quantityRequired: 9,
      });
    });

    it("names a several-line brand's line after the brand, and a one-line brand alone", () => {
      const kreinik = createMockSupplyBrand({ id: "brand-k", name: "Kreinik" });
      const braid = makeThread({ id: "pt-2" });
      braid.thread = {
        ...braid.thread,
        id: "thread-2",
        colorCode: "002",
        colorName: "Gold",
        brand: kreinik,
        line: createMockThreadLine({ name: "Very Fine #4 Braid" }),
      };
      braid.threadId = "thread-2";
      render(
        <SuppliesTab
          project={defaultProject}
          supplies={{ threads: [makeThread(), braid], beads: [], specialty: [] }}
        />,
      );

      expect(screen.getByText("Kreinik · Very Fine #4 Braid")).toBeInTheDocument();
      expect(screen.getByText("DMC")).toBeInTheDocument();
    });

    it("marks a discontinued thread's row with the word and its note, and only that row", () => {
      const lavender = makeThread({ id: "pt-2" });
      lavender.thread = {
        ...lavender.thread,
        id: "thread-2",
        colorCode: "3887",
        colorName: "Ultra Light Lavender",
        discontinued: true,
        substituteNote: "Usual swap: 3837 or 208",
      };
      lavender.threadId = "thread-2";
      render(
        <SuppliesTab
          project={defaultProject}
          supplies={{ threads: [makeThread(), lavender], beads: [makeBead()], specialty: [] }}
        />,
      );

      const markedRow = screen.getByText("3887").closest("tr")!;
      expect(markedRow).toHaveTextContent("Discontinued");
      expect(markedRow).toHaveTextContent("Usual swap: 3837 or 208");
      expect(screen.getAllByText("Discontinued")).toHaveLength(1);
    });

    it("marks a discontinued bead's row with the word and its note, and only that row", () => {
      const allspice = makeBead({ id: "pb-2" });
      allspice.bead = {
        ...allspice.bead,
        id: "bead-2",
        productCode: "02044",
        colorName: "Allspice",
        discontinued: true,
        substituteNote: "Try 02038",
      };
      allspice.beadId = "bead-2";
      render(
        <SuppliesTab
          project={defaultProject}
          supplies={{ threads: [makeThread()], beads: [makeBead(), allspice], specialty: [] }}
        />,
      );

      const markedRow = screen.getByText("02044").closest("tr")!;
      expect(markedRow).toHaveTextContent("Discontinued");
      expect(markedRow).toHaveTextContent("Try 02038");
      expect(markedRow).toHaveTextContent("1 of 3");
      expect(screen.getAllByText("Discontinued")).toHaveLength(1);
    });

    it("names a bead's line after its brand", () => {
      const bead = makeBead();
      bead.bead = { ...bead.bead, line: "Glass Seed" };
      render(
        <SuppliesTab
          project={defaultProject}
          supplies={{ threads: [], beads: [bead], specialty: [] }}
        />,
      );

      expect(screen.getByText("DMC · Glass Seed")).toBeInTheDocument();
    });

    it("transforms ProjectBeadWithBead to SupplyRow (productCode -> code)", () => {
      render(
        <SuppliesTab
          project={defaultProject}
          supplies={{ threads: [], beads: [makeBead()], specialty: [] }}
        />,
      );
      // Bead code "00123" should appear
      expect(screen.getByText("00123")).toBeInTheDocument();
      // Bead name "Red" should appear
      expect(screen.getByText("Red")).toBeInTheDocument();
    });

    it("transforms ProjectSpecialtyWithItem to SupplyRow (productCode -> code, description appended)", () => {
      render(
        <SuppliesTab
          project={defaultProject}
          supplies={{ threads: [], beads: [], specialty: [makeSpecialty()] }}
        />,
      );
      // Specialty code "K001" should appear
      expect(screen.getByText("K001")).toBeInTheDocument();
    });
  });

  describe("sort toggle", () => {
    it('default sort is "added" (Added button has aria-pressed=true)', () => {
      render(
        <SuppliesTab
          project={defaultProject}
          supplies={{ threads: [makeThread()], beads: [], specialty: [] }}
        />,
      );
      const addedBtn = screen.getByRole("button", { name: "Added" });
      const azBtn = screen.getByRole("button", { name: "A-Z" });
      expect(addedBtn).toHaveAttribute("aria-pressed", "true");
      expect(azBtn).toHaveAttribute("aria-pressed", "false");
    });

    it("shows the newest at the top of each section", () => {
      const thread = (id: string, colorName: string) =>
        makeThread({
          id,
          thread: {
            line: createMockThreadLine(),
            ...createMockThread({ id: `t-${id}`, colorName }),
            brand: mockBrand,
          },
        });
      const bead = (id: string, colorName: string) =>
        makeBead({
          id,
          bead: { ...createMockBead({ id: `b-${id}`, colorName }), brand: mockBrand },
        });
      const specialty = (id: string, colorName: string) =>
        makeSpecialty({
          id,
          specialtyItem: {
            ...createMockSpecialtyItem({ id: `s-${id}`, colorName, description: "" }),
            brand: mockBrand,
          },
        });
      render(
        <SuppliesTab
          project={defaultProject}
          supplies={{
            threads: [
              thread("1", "Thread one"),
              thread("2", "Thread two"),
              thread("3", "Thread three"),
            ],
            beads: [bead("1", "Bead one"), bead("2", "Bead two")],
            specialty: [specialty("1", "Specialty one"), specialty("2", "Specialty two")],
          }}
        />,
      );

      const names = screen.getAllByText(/^(Thread|Bead|Specialty) (one|two|three)$/);
      expect(names.map((n) => n.textContent)).toEqual([
        "Thread three",
        "Thread two",
        "Thread one",
        "Bead two",
        "Bead one",
        "Specialty two",
        "Specialty one",
      ]);
    });

    it("clicking A-Z button sorts rows alphabetically by code", async () => {
      const user = userEvent.setup();
      const threads = [
        makeThread({
          id: "pt-a",
          thread: {
            line: createMockThreadLine(),
            ...createMockThread({
              id: "t-a",
              colorCode: "111",
              colorName: "A Thread",
              hexColor: "#FFF",
            }),
            brand: mockBrand,
          },
        }),
        makeThread({
          id: "pt-z",
          thread: {
            line: createMockThreadLine(),
            ...createMockThread({
              id: "t-z",
              colorCode: "Zzz",
              colorName: "Z Thread",
              hexColor: "#000",
            }),
            brand: mockBrand,
          },
        }),
      ];
      render(
        <SuppliesTab project={defaultProject} supplies={{ threads, beads: [], specialty: [] }} />,
      );

      // "Zzz" was added last, so it starts at the top
      const allCodes = screen.getAllByText(/Zzz|111/);
      expect(allCodes[0]).toHaveTextContent("Zzz");
      expect(allCodes[1]).toHaveTextContent("111");

      // Click A-Z
      await user.click(screen.getByRole("button", { name: "A-Z" }));

      // Now "111" should appear before "Zzz" (numeric sorting)
      const sortedCodes = screen.getAllByText(/Zzz|111/);
      expect(sortedCodes[0]).toHaveTextContent("111");
      expect(sortedCodes[1]).toHaveTextContent("Zzz");
    });

    it("A-Z uses the shared code order, so two spellings of one number land the same way every time", async () => {
      const user = userEvent.setup();
      const codeThread = (id: string, colorCode: string) =>
        makeThread({
          id: `pt-${id}`,
          thread: {
            line: createMockThreadLine(),
            ...createMockThread({ id: `t-${id}`, colorCode, colorName: `Colour ${id}` }),
            brand: mockBrand,
          },
        });
      render(
        <SuppliesTab
          project={defaultProject}
          supplies={{
            threads: [codeThread("padded", "01"), codeThread("plain", "1")],
            beads: [],
            specialty: [],
          }}
        />,
      );

      await user.click(screen.getByRole("button", { name: "A-Z" }));

      const sortedNames = screen.getAllByText(/^Colour (plain|padded)$/);
      expect(sortedNames.map((n) => n.textContent)).toEqual(["Colour padded", "Colour plain"]);
    });

    it("clicking Added button returns to newest first", async () => {
      const user = userEvent.setup();
      const threads = [
        makeThread({
          id: "pt-a",
          thread: {
            line: createMockThreadLine(),
            ...createMockThread({
              id: "t-a",
              colorCode: "111",
              colorName: "A Thread",
              hexColor: "#FFF",
            }),
            brand: mockBrand,
          },
        }),
        makeThread({
          id: "pt-z",
          thread: {
            line: createMockThreadLine(),
            ...createMockThread({
              id: "t-z",
              colorCode: "Zzz",
              colorName: "Z Thread",
              hexColor: "#000",
            }),
            brand: mockBrand,
          },
        }),
      ];
      render(
        <SuppliesTab project={defaultProject} supplies={{ threads, beads: [], specialty: [] }} />,
      );

      // Sort A-Z
      await user.click(screen.getByRole("button", { name: "A-Z" }));
      // Back to Added
      await user.click(screen.getByRole("button", { name: "Added" }));

      // "Zzz", added last, is back on top
      const codes = screen.getAllByText(/Zzz|111/);
      expect(codes[0]).toHaveTextContent("Zzz");
      expect(codes[1]).toHaveTextContent("111");
    });

    it("sort toggle buttons have aria-pressed attributes", () => {
      render(
        <SuppliesTab
          project={defaultProject}
          supplies={{ threads: [makeThread()], beads: [], specialty: [] }}
        />,
      );
      const addedBtn = screen.getByRole("button", { name: "Added" });
      const azBtn = screen.getByRole("button", { name: "A-Z" });
      expect(addedBtn).toHaveAttribute("aria-pressed");
      expect(azBtn).toHaveAttribute("aria-pressed");
    });
  });

  describe("ServerActionAdapter integration", () => {
    it("instantiates ServerActionAdapter with project.id (renders without error)", () => {
      // The component instantiates the adapter internally -- if project.id is wrong
      // or adapter creation fails, rendering would throw
      render(
        <SuppliesTab
          project={defaultProject}
          supplies={{ threads: [makeThread()], beads: [], specialty: [] }}
        />,
      );
      // Renders the add row (proves adapter was created and passed)
      expect(screen.getByTestId("supply-table-add-row")).toBeInTheDocument();
    });
  });

  describe("back to calculated", () => {
    it("clears the mark and saves the figure from the real table and adapter", async () => {
      const user = userEvent.setup();
      const { updateProjectSupplyQuantity } = await import("@/lib/actions/supply-actions");
      const project = { ...defaultProject, overCount: 1 as const };
      const expected = calculateSkeins({
        stitchCount: 33678,
        fabricCount: DEFAULT_CALC_PARAMS.fabricCount,
        strandCount: 2,
        overCount: 1,
        wastePercent: 20,
        line: createMockThreadLine(),
      });

      render(
        <SuppliesTab
          project={project}
          supplies={{
            threads: [
              makeThread({ stitchCount: 33678, quantityRequired: 30, isNeedOverridden: true }),
            ],
            beads: [],
            specialty: [],
          }}
        />,
      );
      await user.click(screen.getByRole("button", { name: "Back to calculated for 310" }));

      await waitFor(() =>
        expect(updateProjectSupplyQuantity).toHaveBeenCalledWith("pt-1", "thread", {
          quantityRequired: expected,
          isNeedOverridden: false,
        }),
      );
    });

    describe("a stitch count the row has not heard of yet", () => {
      const project = { ...defaultProject, overCount: 1 as const };
      const figureFor = (stitchCount: number) =>
        calculateSkeins({
          stitchCount,
          fabricCount: DEFAULT_CALC_PARAMS.fabricCount,
          strandCount: 2,
          overCount: 1,
          wastePercent: 20,
          line: createMockThreadLine(),
        });
      const supplies = (stitchCount: number) => ({
        threads: [makeThread({ stitchCount, quantityRequired: 10, isNeedOverridden: true })],
        beads: [],
        specialty: [],
      });

      async function typeStitches(user: ReturnType<typeof userEvent.setup>, value: string) {
        await user.click(screen.getByRole("button", { name: "Stitches for 310" }));
        const input = screen.getByRole("spinbutton", { name: "Stitches for 310" });
        await user.clear(input);
        await user.type(input, value);
      }

      async function savedAction() {
        const { updateProjectSupplyQuantity } = await import("@/lib/actions/supply-actions");
        vi.mocked(updateProjectSupplyQuantity).mockClear();
        return vi.mocked(updateProjectSupplyQuantity);
      }

      const backButton = () => screen.getByRole("button", { name: "Back to calculated for 310" });

      function deferredSave() {
        let resolve!: (result: { success: true } | { success: false; error: string }) => void;
        const promise = new Promise<Parameters<typeof resolve>[0]>((r) => (resolve = r));
        return { promise, resolve };
      }

      it("works the figure out from a stitch count typed just before the click", async () => {
        const user = userEvent.setup();
        const save = await savedAction();
        render(<SuppliesTab project={project} supplies={supplies(5000)} />);

        await typeStitches(user, "33678");
        await user.click(backButton());

        await waitFor(() =>
          expect(save).toHaveBeenCalledWith("pt-1", "thread", {
            quantityRequired: figureFor(33678),
            isNeedOverridden: false,
          }),
        );
        expect(figureFor(33678)).not.toBe(figureFor(5000));
      });

      it("forgets a stitch count the save refused", async () => {
        const user = userEvent.setup();
        const save = await savedAction();
        save.mockResolvedValueOnce({ success: false, error: "Supply not found" });
        render(<SuppliesTab project={project} supplies={supplies(5000)} />);

        await typeStitches(user, "33678");
        await user.tab();
        await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
        await user.click(backButton());

        await waitFor(() =>
          expect(save).toHaveBeenLastCalledWith("pt-1", "thread", {
            quantityRequired: figureFor(5000),
            isNeedOverridden: false,
          }),
        );
      });

      it("holds on to a count still saving when the rows change around it", async () => {
        const user = userEvent.setup();
        const save = await savedAction();
        const answer = deferredSave();
        save.mockReturnValueOnce(answer.promise);
        const { rerender } = render(<SuppliesTab project={project} supplies={supplies(5000)} />);

        await typeStitches(user, "33678");
        await user.tab();
        rerender(<SuppliesTab project={project} supplies={supplies(5000)} />);
        await user.click(backButton());
        answer.resolve({ success: true });

        await waitFor(() =>
          expect(save).toHaveBeenLastCalledWith("pt-1", "thread", {
            quantityRequired: figureFor(33678),
            isNeedOverridden: false,
          }),
        );
      });

      it("waits for the stitch save's answer, so a refusal can't leave a figure behind", async () => {
        const user = userEvent.setup();
        const save = await savedAction();
        const answer = deferredSave();
        save.mockReturnValueOnce(answer.promise);
        render(<SuppliesTab project={project} supplies={supplies(5000)} />);

        await typeStitches(user, "33678");
        await user.click(backButton());
        await act(async () => {});
        expect(save).toHaveBeenCalledTimes(1);

        answer.resolve({ success: false, error: "Supply not found" });

        await waitFor(() =>
          expect(save).toHaveBeenLastCalledWith("pt-1", "thread", {
            quantityRequired: figureFor(5000),
            isNeedOverridden: false,
          }),
        );
      });

      it("trusts the row once a refresh has brought it new figures", async () => {
        const user = userEvent.setup();
        const save = await savedAction();
        const { rerender } = render(<SuppliesTab project={project} supplies={supplies(5000)} />);

        await typeStitches(user, "33678");
        await user.tab();
        await act(async () => {});
        rerender(<SuppliesTab project={project} supplies={supplies(12000)} />);
        await user.click(backButton());

        await waitFor(() =>
          expect(save).toHaveBeenLastCalledWith("pt-1", "thread", {
            quantityRequired: figureFor(12000),
            isNeedOverridden: false,
          }),
        );
      });
    });

    it("is not offered on a line still following the calculator", () => {
      render(
        <SuppliesTab
          project={defaultProject}
          supplies={{ threads: [makeThread()], beads: [], specialty: [] }}
        />,
      );

      expect(
        screen.queryByRole("button", { name: "Back to calculated for 310" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("calculator settings exclusion", () => {
    it("does NOT render fabric-count, strand-count or over-count controls", () => {
      render(
        <SuppliesTab
          project={defaultProject}
          supplies={{ threads: [makeThread()], beads: [], specialty: [] }}
        />,
      );
      // Those settings belong to the chart form, never to this tab
      expect(screen.queryByText(/fabric count/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/strand count/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/over \d/i)).not.toBeInTheDocument();
    });
  });

  describe("CalculatorCard integration", () => {
    it("renders CalculatorCard when calculator prop is provided", () => {
      render(
        <SuppliesTab
          project={defaultProject}
          supplies={{ threads: [makeThread()], beads: [], specialty: [] }}
          calculator={{
            fabricOptions: [],
            chartId: "test-chart-id",
            design: { name: "Test Chart", stitchesWide: 100, stitchesHigh: 100 },
          }}
        />,
      );
      expect(screen.getByTestId("calculator-card")).toBeInTheDocument();
      expect(screen.getByText("Skein Calculator")).toBeInTheDocument();
    });

    it("does not render CalculatorCard when calculator prop is not provided", () => {
      render(
        <SuppliesTab
          project={defaultProject}
          supplies={{ threads: [makeThread()], beads: [], specialty: [] }}
        />,
      );
      expect(screen.queryByTestId("calculator-card")).not.toBeInTheDocument();
    });

    it("passes calc params from project to CalculatorCard", () => {
      const customProject = {
        ...defaultProject,
        strandCount: 3,
        overCount: 1 as const,
        wastePercent: 30,
        fabric: { id: "fab-1", name: "Aida", count: 18, brand: { name: "Zweigart" } },
      };
      render(
        <SuppliesTab
          project={customProject}
          supplies={{ threads: [makeThread()], beads: [], specialty: [] }}
          calculator={{
            fabricOptions: [{ value: "fab-1", label: "Zweigart Aida (18ct)", count: 18 }],
            design: { name: "Test Chart", stitchesWide: 100, stitchesHigh: 100 },
            chartId: "test-chart-id",
          }}
        />,
      );
      expect(screen.getByTestId("calc-strands")).toHaveTextContent("3");
      expect(screen.getByTestId("calc-over")).toHaveTextContent("1");
      expect(screen.getByTestId("calc-waste")).toHaveTextContent("30");
      expect(screen.getByTestId("calc-fabric-count")).toHaveTextContent("18");
    });

    it("passes fabric options to CalculatorCard", () => {
      const fabricOptions = [
        { value: "fab-1", label: "Zweigart Aida (14ct)", count: 14 },
        { value: "fab-2", label: "Zweigart Aida (18ct)", count: 18 },
      ];
      render(
        <SuppliesTab
          project={defaultProject}
          supplies={{ threads: [makeThread()], beads: [], specialty: [] }}
          calculator={{
            fabricOptions,
            chartId: "test-chart-id",
            design: { name: "Test Chart", stitchesWide: 100, stitchesHigh: 100 },
          }}
        />,
      );
      expect(screen.getByTestId("calc-fabric-options")).toHaveTextContent("2");
    });
  });

  describe("removing a colour that parts use", () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    const supplies = { threads: [makeThread()], beads: [makeBead()], specialty: [makeSpecialty()] };

    function renderWithParts(...parts: Partial<PartData>[]) {
      render(
        <SuppliesTab
          project={{
            ...defaultProject,
            parts: parts.map((part) => createMockPart({ id: `part-${part.name}`, ...part })),
          }}
          supplies={supplies}
        />,
      );
    }

    it("says the stitches typed for it on those parts go, and nothing where there are none", async () => {
      const user = userEvent.setup();
      renderWithParts(
        {
          name: "January",
          colourIds: ["pt-1", "pb-1"],
          colourStitches: { "pt-1": 420, "pt-2": 9 },
        },
        { name: "February", colourIds: ["pt-1"], colourStitches: { "pt-1": 260 } },
      );

      await user.click(screen.getByRole("button", { name: "Remove 310" }));
      const dialog = await screen.findByRole("dialog");
      expect(dialog).toHaveTextContent("The 680 stitches you typed for it there go too.");
      await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

      await user.click(screen.getByRole("button", { name: "Remove 00123" }));
      expect(await screen.findByRole("dialog")).not.toHaveTextContent("typed");
    });

    it("names both parts a colour is ticked in, and removes it only once she says so", async () => {
      const user = userEvent.setup();
      renderWithParts(
        { name: "January", colourIds: ["pt-1"] },
        { name: "February", colourIds: ["pt-1", "pb-1"] },
        { name: "March", colourIds: ["pb-1"] },
      );

      await user.click(screen.getByRole("button", { name: "Remove 310" }));

      const dialog = await screen.findByRole("dialog", { name: "Remove DMC 310?" });
      expect(dialog).toHaveTextContent("January and February");
      expect(dialog).not.toHaveTextContent("March");
      expect(removeProjectThread).not.toHaveBeenCalled();

      await user.click(within(dialog).getByRole("button", { name: "Remove" }));

      expect(removeProjectThread).toHaveBeenCalledExactlyOnceWith("pt-1");
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    });

    it("keeps the colour on Cancel", async () => {
      const user = userEvent.setup();
      renderWithParts({ name: "January", colourIds: ["pt-1"] });

      await user.click(screen.getByRole("button", { name: "Remove 310" }));
      await user.click(await screen.findByRole("button", { name: "Cancel" }));

      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      expect(removeProjectThread).not.toHaveBeenCalled();
    });

    it("removes a colour no part uses in one tap", async () => {
      const user = userEvent.setup();
      renderWithParts({ name: "January", colourIds: ["pb-1"] });

      await user.click(screen.getByRole("button", { name: "Remove 310" }));

      expect(removeProjectThread).toHaveBeenCalledExactlyOnceWith("pt-1");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it.each([
      ["bead", "00123", "pb-1", removeProjectBead],
      ["specialty item", "K001", "ps-1", removeProjectSpecialty],
    ])("asks before a %s goes from a part too", async (_, code, rowId, remove) => {
      const user = userEvent.setup();
      renderWithParts({ name: "January", colourIds: [rowId] });

      await user.click(screen.getByRole("button", { name: `Remove ${code}` }));

      const dialog = await screen.findByRole("dialog");
      expect(dialog).toHaveTextContent("January");
      expect(remove).not.toHaveBeenCalled();

      await user.click(within(dialog).getByRole("button", { name: "Remove" }));
      expect(remove).toHaveBeenCalledExactlyOnceWith(rowId);
    });
  });

  describe("a thread whose stitches come from the parts", () => {
    const counted = (count: number | null, id: string) =>
      createMockPart({
        id,
        name: id,
        colourIds: ["pt-1"],
        colourStitches: count === null ? {} : { "pt-1": count },
      });
    const thread = (over: Partial<ProjectThreadWithThread> = {}) =>
      makeThread({ stitchCount: 0, quantityRequired: 2, quantityAcquired: 2, ...over });
    function renderParts(parts: ReturnType<typeof counted>[], line = thread()) {
      return render(
        <SuppliesTab
          project={{ ...defaultProject, parts }}
          supplies={{ threads: [line], beads: [], specialty: [] }}
        />,
      );
    }

    it("shows their sum, so far until each is counted, with the reason", () => {
      renderParts([counted(420, "January"), counted(260, "February"), counted(null, "March")]);

      expect(screen.getByRole("button", { name: "Stitches for 310" })).toHaveTextContent("680");
      expect(screen.getByText("2 of its 3 parts counted. More may be needed.")).toBeInTheDocument();
      expect(screen.getByText("sk so far")).toBeInTheDocument();
      expect(screen.getByText(/Total: 2 skeins needed so far/)).toBeInTheDocument();
      expect(screen.getByTitle("2 of 2 so far")).toBeInTheDocument();
    });

    it("shows a plain figure once each is counted, or she types her own", () => {
      const { unmount } = renderParts([counted(420, "January"), counted(260, "February")]);
      expect(screen.getByRole("button", { name: "Stitches for 310" })).toHaveTextContent("680");
      expect(screen.queryByText(/so far|parts counted/)).not.toBeInTheDocument();
      unmount();

      renderParts([counted(420, "January"), counted(null, "March")], thread({ stitchCount: 700 }));

      expect(screen.getByRole("button", { name: "Stitches for 310" })).toHaveTextContent("700");
      expect(screen.queryByText(/so far/)).not.toBeInTheDocument();
    });
  });
});
