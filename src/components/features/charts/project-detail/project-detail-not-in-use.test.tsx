import { beforeEach, describe, expect, it, vi } from "vitest";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { render, screen, userEvent, within } from "@/__tests__/test-utils";
import {
  createMockChartWithRelations,
  createMockFabric,
  createMockFabricBrand,
  createMockPart,
  createMockProjectThread,
  createMockSupplyBrand,
  createMockThread,
  createMockThreadLine,
} from "@/__tests__/mocks";
import { changePartColours } from "@/lib/actions/part-actions";

vi.mock("@/lib/actions/shared-project-actions", () => ({}));
vi.mock("@/lib/actions/storage/chart-file-actions", () => ({}));
vi.mock("@/lib/actions/storage/upload-actions", () => ({}));
vi.mock("@/lib/actions/shared-supply-actions", () => ({}));
vi.mock("@/lib/actions/supply-actions", () => ({}));
vi.mock("@/lib/actions/session-actions", () => ({}));
vi.mock("@/lib/actions/fabric-actions", () => ({}));
vi.mock("@/lib/actions/pattern-dive-actions", () => ({}));
vi.mock("@/lib/actions/part-actions", () => ({ changePartColours: vi.fn() }));
vi.mock("@/lib/actions/chart-actions", () => ({ deleteChart: vi.fn() }));
vi.mock("./hero-cover-banner", () => ({ HeroCoverBanner: () => null }));
vi.mock("./hero-status-badge", () => ({ HeroStatusBadge: () => null }));
vi.mock("./last-stitched-strip", () => ({ LastStitchedStrip: () => null }));
vi.mock("./chart-file-list", () => ({ ChartFileList: () => null }));
vi.mock("@/components/features/supply-table/supply-table", () => ({
  SupplyTable: ({ threads }: { threads: { code: string; stitchCount: number }[] }) => (
    <ul aria-label="Supplies list">
      {threads.map(({ code, stitchCount }) => (
        <li key={code}>{`${code}: ${stitchCount}`}</li>
      ))}
    </ul>
  ),
}));
vi.mock("@/components/features/sessions/project-sessions-tab", () => ({
  ProjectSessionsTab: () => null,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const { ProjectDetailPage } = await import("./project-detail-page");

const thread = (code: string, line: Parameters<typeof createMockProjectThread>[0]) => ({
  ...createMockProjectThread({ id: code, threadId: `t-${code}`, ...line }),
  thread: {
    ...createMockThread({ id: `t-${code}`, colorCode: code, colorName: code }),
    brand: createMockSupplyBrand(),
    line: createMockThreadLine(),
  },
});

/** Black is in hand and used; red is short, not used, and has 200 stitches on January. */
function renderPage({ withFabric = false } = {}) {
  render(
    <ProjectDetailPage
      chart={createMockChartWithRelations({
        isFormalKit: false,
        project: {
          status: "UNSTARTED",
          fabric: withFabric ? { ...createMockFabric(), brand: createMockFabricBrand() } : null,
          parts: [
            createMockPart({
              id: "p1",
              name: "January",
              colourIds: ["321"],
              colourStitches: { "321": 200 },
            }),
            createMockPart({ id: "p2", name: "February" }),
          ],
        },
      })}
      imageUrls={{}}
      supplies={{
        threads: [
          thread("310", { quantityRequired: 1, quantityAcquired: 1 }),
          thread("321", { quantityRequired: 4, quantityAcquired: 0, notInUse: true }),
        ],
        beads: [],
        specialty: [],
      }}
      sessions={[]}
      sessionStats={null}
      activeProjects={[]}
    />,
    { wrapper: withNuqsTestingAdapter({ hasMemory: true }) },
  );
}

async function openPart(name: string) {
  await userEvent.click(screen.getByRole("tab", { name: "Parts" }));
  const row = screen.getByRole("button", { name: new RegExp(`^\\d+\\s*${name}`) });
  await userEvent.click(row);
  return within(document.getElementById(row.getAttribute("aria-controls")!)!);
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(changePartColours).mockResolvedValue({ success: true });
});

describe("a colour the project does not use, on its own page", () => {
  it("is not counted on the kitting checklist, nor waited for", () => {
    renderPage();

    const supplies = screen.getByText("1 item linked").parentElement!;
    expect(supplies.querySelector(".lucide-check")).toBeInTheDocument();
  });

  it("leaves nothing to kit up first once the fabric and the colours in use are in hand", () => {
    renderPage({ withFabric: true });

    expect(screen.queryByRole("button", { name: "Kit up first" })).not.toBeInTheDocument();
  });

  it("is not one of the colours a part is ticked from", async () => {
    renderPage();
    const january = await openPart("January");

    expect(january.getByText("None of the project's 1")).toBeInTheDocument();
  });

  it("keeps its tick and stitches on a part given all the project's colours", async () => {
    renderPage();
    const january = await openPart("January");

    await userEvent.click(january.getByRole("button", { name: "All colours" }));

    expect(changePartColours).toHaveBeenCalledWith(expect.any(String), "p1", {
      colourIds: ["310"],
    });
  });

  it("is not copied to the next part", async () => {
    renderPage();
    const february = await openPart("February");

    expect(february.queryByRole("button", { name: "Same as January" })).not.toBeInTheDocument();
  });

  it("is still in what removing a part says it takes away", async () => {
    renderPage();
    const january = await openPart("January");

    await userEvent.click(january.getByRole("button", { name: "Remove part" }));

    const box = await screen.findByRole("dialog", { name: "Remove January?" });
    expect(box).toHaveTextContent("Its colour ticks go too");
    expect(box).toHaveTextContent("The stitches you typed for them go as well");
  });

  it("stays on the Supplies tab's own list, with its stitches", async () => {
    renderPage();
    await userEvent.click(screen.getByRole("tab", { name: "Supplies" }));

    const rows = within(screen.getByRole("list", { name: "Supplies list" })).getAllByRole(
      "listitem",
    );
    expect(rows.map((row) => row.textContent)).toEqual(
      expect.arrayContaining(["310: 0", "321: 200"]),
    );
  });
});
