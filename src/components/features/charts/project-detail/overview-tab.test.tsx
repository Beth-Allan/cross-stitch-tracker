import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@/__tests__/test-utils";
import {
  createMockBead,
  createMockPart,
  createMockProjectBead,
  createMockProjectSpecialty,
  createMockProjectThread,
  createMockSpecialtyItem,
  createMockSupplyBrand,
  createMockThread,
  createMockThreadLine,
  NO_PARTS,
} from "@/__tests__/mocks";
import type { SupplyLine } from "@/lib/utils/kitting";
import { OverviewTab } from "./overview-tab";
import type { ProjectDetailProps } from "./types";

// Mock the ChartFileList since it's a complex client component with server action dependencies
vi.mock("./chart-file-list", () => ({
  ChartFileList: ({ files }: { chartId: string; files: unknown[] }) => (
    <div data-testid="chart-file-list">Files: {files.length}</div>
  ),
}));

type ChartProp = ProjectDetailProps["chart"];
type SuppliesProp = ProjectDetailProps["supplies"];

function makeChart(
  overrides: {
    project?: Partial<NonNullable<ChartProp["project"]>>;
    chart?: Partial<ChartProp>;
  } = {},
): ChartProp {
  return {
    id: "chart-1",
    name: "Test Pattern",
    isFormalKit: false,
    stitchCount: 45000,
    stitchesWide: 300,
    stitchesHigh: 150,
    coverImageUrl: null,
    coverThumbnailUrl: null,
    files: [],
    notes: null,
    dateAdded: new Date("2025-01-01T12:00:00Z"),
    designer: { id: "d-1", name: "Test Designer" },
    series: null,
    genres: [{ id: "g-1", name: "Sampler" }],
    ...overrides.chart,
    project: {
      id: "proj-1",
      userId: "user-1",
      status: "IN_PROGRESS",
      startDate: new Date("2025-01-15"),
      finishDate: null,
      ffoDate: null,
      startingStitches: 0,
      stitchesCompleted: 12000,
      strandCount: 2,
      overCount: 2,
      wastePercent: 20,
      plannedFabricCount: null,
      ...NO_PARTS,
      storageLocation: { id: "sl-1", name: "Craft Room" },
      stitchingApp: { id: "sa-1", name: "Pattern Keeper" },
      fabric: { id: "f-1", name: "White Aida", count: 14, brand: { name: "Charles Craft" } },
      ...overrides.project,
    },
  };
}

function makeSupplies(overrides: Partial<NonNullable<SuppliesProp>> = {}): SuppliesProp {
  return {
    threads: [],
    beads: [],
    specialty: [],
    ...overrides,
  };
}

type KnownLine = { quantityRequired: number; quantityAcquired: number };

function threadLine(line: SupplyLine): NonNullable<SuppliesProp>["threads"][number] {
  return {
    ...createMockProjectThread(line),
    thread: {
      ...createMockThread(),
      line: createMockThreadLine(),
      brand: createMockSupplyBrand(),
    },
  };
}

function beadLine(line: KnownLine): NonNullable<SuppliesProp>["beads"][number] {
  return {
    ...createMockProjectBead(line),
    bead: { ...createMockBead(), brand: createMockSupplyBrand() },
  };
}

function specialtyLine(line: KnownLine): NonNullable<SuppliesProp>["specialty"][number] {
  return {
    ...createMockProjectSpecialty(line),
    specialtyItem: { ...createMockSpecialtyItem(), brand: createMockSupplyBrand() },
  };
}

describe("OverviewTab", () => {
  describe("section ordering by status", () => {
    it("renders Progress section first for IN_PROGRESS", () => {
      const chart = makeChart({ project: { status: "IN_PROGRESS" } });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      const headings = screen.getAllByRole("heading", { level: 3 });
      const headingTexts = headings.map((h) => h.textContent);

      expect(headingTexts.indexOf("Stitching Progress")).toBeLessThan(
        headingTexts.indexOf("Pattern Details"),
      );
    });

    it("renders Kitting Checklist first for UNSTARTED", () => {
      const chart = makeChart({ project: { status: "UNSTARTED", stitchesCompleted: 0 } });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      const headings = screen.getAllByRole("heading", { level: 3 });
      const headingTexts = headings.map((h) => h.textContent);

      expect(headingTexts.indexOf("Kitting Checklist")).toBeLessThan(
        headingTexts.indexOf("Pattern Details"),
      );
    });

    it("renders Completion section first for FINISHED", () => {
      const chart = makeChart({
        project: {
          status: "FINISHED",
          finishDate: new Date("2025-06-01"),
          stitchesCompleted: 45000,
        },
      });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      const headings = screen.getAllByRole("heading", { level: 3 });
      const headingTexts = headings.map((h) => h.textContent);

      expect(headingTexts.indexOf("Completion")).toBeLessThan(
        headingTexts.indexOf("Pattern Details"),
      );
    });

    it("renders Project Setup section for FINISHED status", () => {
      const chart = makeChart({
        project: {
          status: "FINISHED",
          finishDate: new Date("2025-06-01"),
          stitchesCompleted: 45000,
        },
      });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      expect(screen.getByText("Project Setup")).toBeInTheDocument();
    });

    it("renders Project Setup section for FFO status", () => {
      const chart = makeChart({
        project: {
          status: "FFO",
          finishDate: new Date("2025-06-01"),
          ffoDate: new Date("2025-07-01"),
          stitchesCompleted: 45000,
        },
      });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      expect(screen.getByText("Project Setup")).toBeInTheDocument();
    });

    it.each(["UNSTARTED", "KITTING", "KITTED"] as const)(
      "puts the progress card first for %s once stitches are done, its starting stitches in it",
      (status) => {
        const chart = makeChart({
          project: { status, startingStitches: 3000, stitchesCompleted: 3000 },
        });
        render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

        expect(screen.getAllByRole("heading", { level: 3 })[0]).toHaveTextContent(
          "Stitching Progress",
        );
        expect(screen.getByText("Starting Stitches")).toBeInTheDocument();
        expect(screen.getByText("3,000 stitches")).toBeInTheDocument();
      },
    );

    it("does NOT render Progress or Kitting for KITTED", () => {
      const chart = makeChart({ project: { status: "KITTED", stitchesCompleted: 0 } });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      expect(screen.queryByText("Stitching Progress")).not.toBeInTheDocument();
      expect(screen.queryByText("Kitting Checklist")).not.toBeInTheDocument();
    });
  });

  describe("Pattern Details section", () => {
    it("always renders Pattern Details", () => {
      const chart = makeChart();
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      expect(screen.getByText("Pattern Details")).toBeInTheDocument();
    });

    it("labels a worked-out stitch count '(approx.)', as the gallery does", () => {
      const chart = makeChart({ chart: { stitchCount: 0, stitchesWide: 255, stitchesHigh: 284 } });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      expect(screen.getByText("72,420 (approx.)")).toBeInTheDocument();
    });

    it("shows stitch count formatted with commas", () => {
      const chart = makeChart({ chart: { stitchCount: 45000 } });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      expect(screen.getByText("45,000")).toBeInTheDocument();
    });

    it.each([
      { missing: "both dimensions", stitchesWide: 0, stitchesHigh: 0 },
      { missing: "the width", stitchesWide: 0, stitchesHigh: 150 },
      { missing: "the height", stitchesWide: 300, stitchesHigh: 0 },
    ])(
      "shows no Dimensions row and no stray 0 without $missing",
      ({ stitchesWide, stitchesHigh }) => {
        const chart = makeChart({ chart: { stitchCount: 45000, stitchesWide, stitchesHigh } });
        render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

        expect(screen.queryByText("Dimensions")).not.toBeInTheDocument();
        expect(screen.queryByText("0")).not.toBeInTheDocument();
      },
    );

    it("shows dimensions when available", () => {
      const chart = makeChart({ chart: { stitchesWide: 300, stitchesHigh: 150 } });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      expect(screen.getByText(/300w\s*[x\u00D7]\s*150h/)).toBeInTheDocument();
    });

    it("links the chart's series and says how many are in it", () => {
      const chart = makeChart({
        chart: { series: { id: "series-1", name: "Mini Bottles", totalCount: 12 } },
      });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      const link = screen.getByRole("link", { name: "Mini Bottles" });
      expect(link).toHaveAttribute("href", "/series/series-1");
      expect(link.parentElement).toHaveTextContent("Mini Bottles (12 in series)");
    });

    it("gives no number for a series whose size was never entered", () => {
      const chart = makeChart({
        chart: { series: { id: "series-1", name: "Mini Bottles", totalCount: null } },
      });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      expect(screen.getByRole("link", { name: "Mini Bottles" })).toBeInTheDocument();
      expect(screen.queryByText(/in series/)).toBeNull();
    });

    it("has no Series row for a chart outside any series", () => {
      render(<OverviewTab chart={makeChart()} supplies={makeSupplies()} sessionCount={0} />);
      expect(screen.queryByText("Series")).toBeNull();
    });

    it("shows designer name", () => {
      const chart = makeChart();
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      expect(screen.getByText("Test Designer")).toBeInTheDocument();
    });

    it("shows genre names", () => {
      const chart = makeChart({
        chart: {
          genres: [
            { id: "g-1", name: "Sampler" },
            { id: "g-2", name: "Animals" },
          ],
        },
      });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      expect(screen.getByText(/Sampler/)).toBeInTheDocument();
      expect(screen.getByText(/Animals/)).toBeInTheDocument();
    });
  });

  describe("Dates section", () => {
    it("shows formatted date added", () => {
      const chart = makeChart();
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      // formatDateOnly produces "Jan 1, 2025" style
      expect(screen.getByText(/Jan 1, 2025/)).toBeInTheDocument();
    });

    it("shows formatted start date when present", () => {
      const chart = makeChart({ project: { startDate: new Date("2025-01-15") } });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      expect(screen.getByText(/Jan 15, 2025/)).toBeInTheDocument();
    });

    it("shows finish date for completed projects", () => {
      const chart = makeChart({
        project: {
          status: "FINISHED",
          finishDate: new Date("2025-06-01"),
          stitchesCompleted: 45000,
        },
      });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      // Date appears in both Completion and Dates sections
      const matches = screen.getAllByText(/Jun 1, 2025/);
      expect(matches.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe("Project Setup section", () => {
    it("shows storage location name", () => {
      const chart = makeChart();
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      expect(screen.getByText("Craft Room")).toBeInTheDocument();
    });

    it("shows stitching app name", () => {
      const chart = makeChart();
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      expect(screen.getByText("Pattern Keeper")).toBeInTheDocument();
    });

    it("shows fabric name and count", () => {
      const chart = makeChart();
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      expect(screen.getByText(/White Aida/)).toBeInTheDocument();
      expect(screen.getByText(/14/)).toBeInTheDocument();
    });
  });

  describe("Progress section", () => {
    it("shows ProgressBar for IN_PROGRESS status", () => {
      const chart = makeChart({ project: { status: "IN_PROGRESS", stitchesCompleted: 12000 } });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      expect(screen.getByRole("progressbar")).toBeInTheDocument();
    });

    it("shows completed stitch count", () => {
      const chart = makeChart({ project: { status: "IN_PROGRESS", stitchesCompleted: 12000 } });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      expect(screen.getByText(/12,000/)).toBeInTheDocument();
    });
  });

  describe("a SAL with parts still to come", () => {
    const FINISHED = new Date("2026-06-01T12:00:00Z");

    function renderSal(finished: number, out: number, partsExpected: number | null = 12) {
      const parts = Array.from({ length: out }, (_, i) =>
        createMockPart({
          id: `part-${i + 1}`,
          stitchCount: 1000,
          finishedAt: i < finished ? FINISHED : null,
        }),
      );
      const chart = makeChart({
        chart: { stitchCount: 12000 },
        project: { stitchesCompleted: 3000, partsExpected, parts },
      });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={3} />);
      return screen.getAllByRole("progressbar").map((bar) => bar.getAttribute("aria-valuenow"));
    }

    it("fills the bar and says Caught up, beside a second bar for the whole design", () => {
      expect(renderSal(3, 3)).toEqual(["100", "25"]);
      expect(screen.getByText("Caught up")).toBeInTheDocument();
      expect(screen.getByText("25% of the whole design")).toBeInTheDocument();
      expect(screen.getByText("9,000 stitches")).toBeInTheDocument();
    });

    it("measures the first bar against the parts that are out once a new one arrives", () => {
      expect(renderSal(3, 4)).toEqual(["75", "25"]);
      expect(screen.queryByText("Caught up")).not.toBeInTheDocument();
      expect(screen.getByText("75% of the parts out")).toBeInTheDocument();
      expect(screen.getByText("25% of the whole design")).toBeInTheDocument();
    });

    it("keeps the one bar where no number is expected", () => {
      expect(renderSal(3, 3, null)).toEqual(["25"]);
      expect(screen.queryByText("Caught up")).not.toBeInTheDocument();
    });
  });

  describe("Kitting Checklist", () => {
    it("KIT-008: a formal kit has its fabric and supplies ready with nothing linked", () => {
      const chart = makeChart({
        chart: { isFormalKit: true },
        project: { status: "KITTING", fabric: null },
      });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      expect(screen.getAllByText("Included in the kit")).toHaveLength(2);
      expect(screen.queryByText("Not assigned")).not.toBeInTheDocument();
      expect(screen.queryByText("None added")).not.toBeInTheDocument();
    });

    it("a chart that is not a kit still says its fabric and supplies are missing", () => {
      const chart = makeChart({ project: { status: "KITTING", fabric: null } });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      expect(screen.getByText("Not assigned")).toBeInTheDocument();
      expect(screen.getByText("None added")).toBeInTheDocument();
      expect(screen.queryByText("Included in the kit")).not.toBeInTheDocument();
    });

    describe("the Supplies tick", () => {
      const BOUGHT = { quantityRequired: 2, quantityAcquired: 2 };
      const PART_BOUGHT = { quantityRequired: 2, quantityAcquired: 1 };
      const NOT_BOUGHT = { quantityRequired: 2, quantityAcquired: 0 };

      function isSuppliesTicked(
        supplies: SuppliesProp,
        isFormalKit = false,
        project: Partial<NonNullable<ChartProp["project"]>> = {},
      ): boolean {
        const chart = makeChart({
          chart: { isFormalKit },
          project: { status: "KITTING", ...project },
        });
        render(<OverviewTab chart={chart} supplies={supplies} sessionCount={0} />);
        const item = screen.getByText("Supplies").parentElement;
        return item?.querySelector(".lucide-check") != null;
      }

      it("is on when every listed supply is in hand", () => {
        const supplies = makeSupplies({
          threads: [threadLine(BOUGHT)],
          beads: [beadLine(BOUGHT)],
          specialty: [specialtyLine({ quantityRequired: 1, quantityAcquired: 3 })],
        });

        expect(isSuppliesTicked(supplies)).toBe(true);
      });

      it.each([
        { missing: "a thread not bought", supplies: { threads: [threadLine(NOT_BOUGHT)] } },
        { missing: "a thread part bought", supplies: { threads: [threadLine(PART_BOUGHT)] } },
        { missing: "a bead", supplies: { beads: [beadLine(NOT_BOUGHT)] } },
        { missing: "a specialty item", supplies: { specialty: [specialtyLine(NOT_BOUGHT)] } },
        {
          missing: "a thread whose need is unknown (KIT-007)",
          supplies: { threads: [threadLine({ quantityRequired: null, quantityAcquired: 5 })] },
        },
      ])("is off while the one thing missing is $missing", ({ supplies }) => {
        const bought = threadLine(BOUGHT);
        const listed = makeSupplies({
          ...supplies,
          threads: [bought, ...(supplies.threads ?? [])],
        });

        expect(isSuppliesTicked(listed)).toBe(false);
      });

      it.each<{ counted: string; february: Record<string, number>; ticked: boolean }>([
        { counted: "one of its two parts", february: {}, ticked: false },
        { counted: "both its parts", february: { "pt-1": 260 }, ticked: true },
      ])(
        "KIT-009: a thread in hand and counted for $counted ticks it: $ticked",
        ({ february, ticked }) => {
          const supplies = makeSupplies({ threads: [threadLine(BOUGHT)] });
          const parts = [
            createMockPart({ colourIds: ["pt-1"], colourStitches: { "pt-1": 420 } }),
            createMockPart({ id: "part-2", colourIds: ["pt-1"], colourStitches: february }),
          ];

          expect(isSuppliesTicked(supplies, false, { parts })).toBe(ticked);
        },
      );

      it("is off with nothing listed", () => {
        expect(isSuppliesTicked(makeSupplies())).toBe(false);
      });

      it("KIT-008: a formal kit's threads never hold it back", () => {
        const supplies = makeSupplies({ threads: [threadLine(NOT_BOUGHT)] });

        expect(isSuppliesTicked(supplies, true)).toBe(true);
      });

      it("KIT-008: a formal kit with nothing listed is ticked", () => {
        expect(isSuppliesTicked(makeSupplies(), true)).toBe(true);
      });

      it.each([
        { listed: "bead", supplies: { beads: [beadLine(NOT_BOUGHT)] } },
        { listed: "specialty item", supplies: { specialty: [specialtyLine(NOT_BOUGHT)] } },
      ])("KIT-008: a formal kit's unbought $listed keeps it off", ({ supplies }) => {
        expect(isSuppliesTicked(makeSupplies(supplies), true)).toBe(false);
      });
    });

    it("shows fabric status for UNSTARTED", () => {
      const chart = makeChart({ project: { status: "UNSTARTED", stitchesCompleted: 0 } });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      expect(screen.getByText("Kitting Checklist")).toBeInTheDocument();
      // Fabric text appears in both Kitting Checklist and Project Setup sections
      const fabricMatches = screen.getAllByText(/White Aida/);
      expect(fabricMatches.length).toBeGreaterThanOrEqual(1);
    });

    it("shows 'N files attached' when files array has items", () => {
      const chart = makeChart({
        chart: {
          files: [
            {
              id: "f-1",
              url: "files/chart-1/abc.pdf",
              filename: "pattern.pdf",
              mimeType: "application/pdf",
              fileSize: 1024,
              label: null,
              notes: null,
              createdAt: new Date("2026-01-15"),
            },
            {
              id: "f-2",
              url: "files/chart-1/def.png",
              filename: "photo.png",
              mimeType: "image/png",
              fileSize: 2048,
              label: null,
              notes: null,
              createdAt: new Date("2026-01-14"),
            },
          ],
        },
        project: { status: "UNSTARTED", stitchesCompleted: 0 },
      });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      expect(screen.getByText("2 files attached")).toBeInTheDocument();
    });

    it("shows 'Not uploaded' when files array is empty", () => {
      const chart = makeChart({
        chart: { files: [] },
        project: { status: "UNSTARTED", stitchesCompleted: 0 },
      });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      expect(screen.getByText("Not uploaded")).toBeInTheDocument();
    });

    it("shows singular 'file attached' for single file", () => {
      const chart = makeChart({
        chart: {
          files: [
            {
              id: "f-1",
              url: "files/chart-1/abc.pdf",
              filename: "pattern.pdf",
              mimeType: "application/pdf",
              fileSize: 1024,
              label: null,
              notes: null,
              createdAt: new Date("2026-01-15"),
            },
          ],
        },
        project: { status: "UNSTARTED", stitchesCompleted: 0 },
      });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      expect(screen.getByText("1 file attached")).toBeInTheDocument();
    });
  });

  describe("Completion section", () => {
    it("shows finish date for FINISHED status", () => {
      const chart = makeChart({
        project: {
          status: "FINISHED",
          finishDate: new Date("2025-06-15"),
          stitchesCompleted: 45000,
        },
      });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      expect(screen.getByText("Completion")).toBeInTheDocument();
      // Date appears in both Completion and Dates sections
      const dateMatches = screen.getAllByText(/Jun 15, 2025/);
      expect(dateMatches.length).toBeGreaterThanOrEqual(1);
    });

    it("shows FFO date for FFO status", () => {
      const chart = makeChart({
        project: {
          status: "FFO",
          finishDate: new Date("2025-06-15"),
          ffoDate: new Date("2025-07-01"),
          stitchesCompleted: 45000,
        },
      });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      // FFO date appears in both Completion and Dates sections
      const ffoMatches = screen.getAllByText(/Jul 1, 2025/);
      expect(ffoMatches.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe("Conditional stitchesCompleted display (D-06)", () => {
    it("shows auto-calculated text when sessionCount > 0", () => {
      const chart = makeChart({
        project: { status: "IN_PROGRESS", stitchesCompleted: 12000 },
      });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={5} />);

      expect(screen.getByText(/Auto-calculated from 5 sessions/)).toBeInTheDocument();
    });

    it("does not show auto-calculated text when sessionCount is 0", () => {
      const chart = makeChart({
        project: { status: "IN_PROGRESS", stitchesCompleted: 12000 },
      });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />);

      expect(screen.queryByText(/Auto-calculated/)).not.toBeInTheDocument();
    });

    it("uses singular 'session' when sessionCount is 1", () => {
      const chart = makeChart({
        project: { status: "IN_PROGRESS", stitchesCompleted: 500 },
      });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={1} />);

      expect(screen.getByText(/Auto-calculated from 1 session$/)).toBeInTheDocument();
    });

    const finishedPart = (untracked: number) =>
      createMockPart({
        stitchCount: 2700,
        finishedAt: new Date("2026-03-28T00:00:00Z"),
        untracked,
      });

    it.each([
      ["starting stitches", { startingStitches: 3000 }, "5 sessions and 3,000 starting stitches"],
      ["a top-up", { parts: [finishedPart(220)] }, "5 sessions and 220 untracked stitches"],
      [
        "both, over two parts",
        { startingStitches: 3000, parts: [finishedPart(220), finishedPart(80)] },
        "5 sessions, 3,000 starting stitches, and 300 untracked stitches",
      ],
      ["parts with neither", { parts: [finishedPart(0)] }, "5 sessions"],
    ])("says what else the figure is made of: %s", (_, project, sources) => {
      const chart = makeChart({
        project: { status: "IN_PROGRESS", stitchesCompleted: 12000, ...project },
      });
      render(<OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={5} />);

      expect(screen.getByText(`Auto-calculated from ${sources}`)).toBeInTheDocument();
    });

    it("renders stitchesCompleted in styled read-only span when sessions exist", () => {
      const chart = makeChart({
        project: { status: "IN_PROGRESS", stitchesCompleted: 12000 },
      });
      const { container } = render(
        <OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={3} />,
      );

      // The read-only span uses min-h-11 which distinguishes it from the ProgressBar percentage
      const readOnlySpan = container.querySelector("span.min-h-11.font-mono.tabular-nums");
      expect(readOnlySpan).toBeInTheDocument();
      expect(readOnlySpan?.textContent).toContain("12,000");
    });

    it("does not render read-only styled span when no sessions", () => {
      const chart = makeChart({
        project: { status: "IN_PROGRESS", stitchesCompleted: 12000 },
      });
      const { container } = render(
        <OverviewTab chart={chart} supplies={makeSupplies()} sessionCount={0} />,
      );

      // No read-only span with min-h-11 styling
      const readOnlySpan = container.querySelector("span.min-h-11.font-mono.tabular-nums");
      expect(readOnlySpan).not.toBeInTheDocument();
    });
  });
});
