import { beforeEach, describe, expect, it, vi } from "vitest";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { fireEvent, render, screen, userEvent, within } from "@/__tests__/test-utils";
import {
  createMockChartFile,
  createMockChartWithRelations,
  createMockPart,
} from "@/__tests__/mocks";
import { getChartFileDownloadUrl } from "@/lib/actions/storage/chart-file-actions";
import type { ChartFileData, PartData } from "@/types/chart";
import { ProjectDetailPage } from "./project-detail-page";

vi.mock("@/lib/actions/shared-project-actions", () => ({}));
vi.mock("@/lib/actions/storage/chart-file-actions", () => ({ getChartFileDownloadUrl: vi.fn() }));
vi.mock("@/lib/actions/storage/upload-actions", () => ({}));
vi.mock("@/lib/actions/supply-actions", () => ({}));
vi.mock("@/lib/actions/part-actions", () => ({}));
vi.mock("@/lib/actions/session-actions", () => ({}));
vi.mock("@/lib/actions/chart-actions", () => ({}));
vi.mock("@/components/features/stats/record-celebration", () => ({ fireCelebration: vi.fn() }));
vi.mock("./project-detail-hero", () => ({ ProjectDetailHero: () => <p>The hero</p> }));
vi.mock("./supplies-tab", () => ({ SuppliesTab: () => null }));
vi.mock("@/components/features/sessions/project-sessions-tab", () => ({
  ProjectSessionsTab: () => null,
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const FINISHED = { finishedAt: new Date("2026-02-01T12:00:00Z") };

function stitchedOn(day: string) {
  const session = { id: `session-${day}`, date: new Date(day), createdAt: new Date(day) };
  return { sessions: [{ stitches: 100, session }] };
}

/** Parts named and sized alike, each changed by what is given for its name. */
function partsNamed(names: string[], changes: Record<string, Partial<PartData>> = {}) {
  return names.map((name) =>
    createMockPart({ id: name, name, stitchCount: 2700, ...changes[name] }),
  );
}

/** Twelve months, two finished, March the last one stitched. */
const TWELVE = partsNamed(MONTHS, {
  January: { ...FINISHED, stitched: 2700 },
  February: { ...FINISHED, stitched: 2480, ...stitchedOn("2026-12-20") },
  March: { stitched: 1674, ...stitchedOn("2026-12-10") },
  April: { stitched: 324, ...stitchedOn("2026-12-01") },
});

function renderPage({
  parts,
  partsExpected = null,
  files = [],
  imageUrls = {},
  stitchCount = 32400,
  stitchesCompleted = 0,
}: {
  parts: PartData[];
  partsExpected?: number | null;
  stitchCount?: number;
  stitchesCompleted?: number;
  files?: ChartFileData[];
  imageUrls?: Record<string, string>;
}) {
  const chart = createMockChartWithRelations({
    name: "Twelve Months",
    stitchCount,
    project: { status: "IN_PROGRESS", parts, partsExpected, stitchesCompleted },
  });
  return render(
    <ProjectDetailPage
      chart={{ ...chart, files }}
      imageUrls={imageUrls}
      supplies={{ threads: [], beads: [], specialty: [] }}
      sessions={[]}
      sessionStats={null}
      activeProjects={[]}
    />,
    { wrapper: withNuqsTestingAdapter({ hasMemory: true }) },
  );
}

const strip = () => within(screen.getByRole("region", { name: "Last stitched" }));
const squares = () => within(screen.getByRole("list", { name: "Parts" })).getAllByRole("listitem");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("the Parts card on the Overview", () => {
  it("is the first card, and counts the parts finished and to go", () => {
    renderPage({ parts: TWELVE, partsExpected: 12 });

    expect(screen.getAllByRole("heading", { level: 3 })[0]).toHaveTextContent("Parts");
    expect(screen.getByText(/^of \d+ finished/)).toHaveTextContent(/^2 of 12 finished · 10 to go$/);
    expect(squares()).toHaveLength(12);
  });

  it("gives each part's square its percentage", () => {
    renderPage({ parts: TWELVE, partsExpected: 12 });

    expect(squares().map((square) => square.textContent)).toEqual([
      "January, finished100%",
      "February, finished100%",
      "3March, last stitched62%",
      "4April12%",
      "5May0%",
      "6June0%",
      "7July0%",
      "8August0%",
      "9September0%",
      "10October0%",
      "11November0%",
      "12December0%",
    ]);
  });

  it("shows a SAL's parts still to come as nine more squares with no percentage", () => {
    const parts = partsNamed(["Part 1", "Part 2", "Part 3"], {
      "Part 1": FINISHED,
      "Part 2": FINISHED,
    });
    renderPage({ parts, partsExpected: 12 });

    expect(screen.getByText(/^of \d+ finished/)).toHaveTextContent(
      /^2 of 12 finished · 10 to go · 9 not out yet$/,
    );
    expect(squares()).toHaveLength(12);
    expect(squares()[3]).toHaveTextContent(/^4Part 4, not out yet$/);
    expect(screen.getAllByText(/, not out yet$/)).toHaveLength(9);
  });

  it.each([
    [
      "caught up while she waits for the next release",
      partsNamed(["Part 1", "Part 2"], { "Part 1": FINISHED, "Part 2": FINISHED }),
      /^Caught up · 2 of 2 parts out · 25% of the whole design$/,
    ],
    [
      "how far along she is with the parts that are out",
      partsNamed(["Part 1", "Part 2", "Part 3"], { "Part 1": FINISHED, "Part 2": FINISHED }),
      /^67% of the parts out so far · 25% of the whole design$/,
    ],
  ])("says a SAL is %s", (_case, parts, line) => {
    renderPage({ parts, partsExpected: 8, stitchCount: 21600, stitchesCompleted: 5400 });

    const card = within(screen.getByRole("list", { name: "Parts" }).parentElement!);
    expect(card.getByText(/parts out/, { selector: "p" })).toHaveTextContent(line);
  });

  it("says nothing of the parts out once every expected part is in", () => {
    renderPage({ parts: TWELVE, partsExpected: 12, stitchesCompleted: 7398 });

    expect(screen.queryByText(/of the whole design/)).not.toBeInTheDocument();
    expect(screen.queryByText("Caught up")).not.toBeInTheDocument();
  });

  it("draws a hundred of the parts still to come, and says how many more there are", () => {
    renderPage({ parts: partsNamed(["Part 1"]), partsExpected: 12000 });

    expect(screen.getAllByText(/, not out yet$/)).toHaveLength(100);
    expect(squares()).toHaveLength(102);
    expect(squares()[101]).toHaveTextContent(/^\+11,899 more$/);
  });

  it("counts against the parts entered where no number is expected", () => {
    renderPage({ parts: partsNamed(["Skull", "Cat", "Guitar"]) });

    expect(screen.getByText(/^of \d+ finished/)).toHaveTextContent(/^0 of 3 finished · 3 to go$/);
  });

  it("counts against the parts entered where more are in than expected", () => {
    const parts = partsNamed([...MONTHS, "Border", "Title"], {
      January: FINISHED,
      February: FINISHED,
    });
    renderPage({ parts, partsExpected: 12 });

    expect(screen.getByText(/^of \d+ finished/)).toHaveTextContent(/^2 of 14 finished · 12 to go$/);
    expect(squares()).toHaveLength(14);
  });

  it("gives no percentage to a part with no size, on its square or as the last stitched", () => {
    const parts = partsNamed(["Part 1"], {
      "Part 1": { stitchCount: null, stitched: 620, ...stitchedOn("2026-12-10") },
    });
    renderPage({ parts });

    expect(squares()[0]).toHaveTextContent(/^1Part 1, last stitched$/);
    expect(screen.getByText(/^Last stitched:/)).toHaveTextContent(/^Last stitched: Part 1$/);
  });

  it("names the last part stitched with its percentage", () => {
    renderPage({ parts: TWELVE });

    expect(screen.getByText(/^Last stitched:/)).toHaveTextContent(/^Last stitched: March · 62%$/);
  });

  it("puts a finished part's picture in its square, and the tick alone when it cannot be shown", () => {
    const parts = partsNamed(["January", "February"], {
      January: { ...FINISHED, pictureKey: "parts/jan.jpg" },
      February: { pictureKey: "parts/feb.jpg" },
    });
    renderPage({
      parts,
      imageUrls: {
        "parts/jan.jpg": "https://r2.example.com/jan.jpg",
        "parts/feb.jpg": "https://r2.example.com/feb.jpg",
      },
    });

    const picture = squares()[0].querySelector("img")!;
    expect(picture).toHaveAttribute("src", "https://r2.example.com/jan.jpg");
    expect(squares()[1].querySelector("img")).toBeNull();

    fireEvent.error(picture);
    expect(squares()[0].querySelector("img")).toBeNull();
    expect(squares()[0]).toHaveTextContent("January, finished");
  });

  it("draws the small copy of a picture in its square, and the full one where a part has none", () => {
    const parts = partsNamed(["January", "February"], {
      January: { ...FINISHED, pictureKey: "parts/jan.webp", thumbnailKey: "parts/jan-small.webp" },
      February: { ...FINISHED, pictureKey: "parts/feb.webp", thumbnailKey: null },
    });
    renderPage({
      parts,
      imageUrls: {
        "parts/jan.webp": "https://r2.example.com/jan.webp",
        "parts/jan-small.webp": "https://r2.example.com/jan-small.webp",
        "parts/feb.webp": "https://r2.example.com/feb.webp",
      },
    });

    expect(squares().map((square) => square.querySelector("img")?.getAttribute("src"))).toEqual([
      "https://r2.example.com/jan-small.webp",
      "https://r2.example.com/feb.webp",
    ]);
  });

  it("opens the Parts tab from See all parts", async () => {
    renderPage({ parts: TWELVE });

    await userEvent.click(screen.getByRole("button", { name: "See all parts" }));

    expect(screen.getByRole("tab", { name: "Parts" })).toHaveAttribute("data-active");
  });
});

describe("the Last stitched strip", () => {
  const MARCH_PDF = createMockChartFile({ id: "mar-pdf", partId: "March" });

  it("sits above the tabs with the part of the newest session, its line and its percentage", () => {
    renderPage({ parts: TWELVE });

    expect(strip().getByText("March")).toBeInTheDocument();
    expect(strip().getByText(/stitches/)).toHaveTextContent(/^1,674 of 2,700 stitches · 62%$/);
    const region = screen.getByRole("region", { name: "Last stitched" });
    expect(region.compareDocumentPosition(screen.getByText("The hero"))).toBe(
      Node.DOCUMENT_POSITION_PRECEDING,
    );
    expect(region.compareDocumentPosition(screen.getByRole("tablist"))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it("opens that part's file, the first she added, and no other part's", async () => {
    vi.mocked(getChartFileDownloadUrl).mockResolvedValue({
      success: true,
      url: "https://r2.example.com/march.pdf",
      filename: "march.pdf",
      mimeType: "application/pdf",
    });
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    const later = createMockChartFile({
      id: "mar-key",
      partId: "March",
      createdAt: new Date("2026-12-05T10:00:00Z"),
    });
    const april = createMockChartFile({ id: "apr-pdf", partId: "April" });
    renderPage({ parts: TWELVE, files: [april, later, MARCH_PDF] });

    await userEvent.click(strip().getByRole("button", { name: "Open pattern" }));

    expect(getChartFileDownloadUrl).toHaveBeenCalledExactlyOnceWith("mar-pdf");
    expect(open).toHaveBeenCalledWith("https://r2.example.com/march.pdf", "_blank");
    open.mockRestore();
  });

  it("leaves Open pattern off when the part has no file", () => {
    renderPage({ parts: TWELVE, files: [createMockChartFile({ partId: "April" })] });

    expect(strip().queryByRole("button", { name: "Open pattern" })).not.toBeInTheDocument();
    expect(strip().getByRole("button", { name: "Log Stitches" })).toBeInTheDocument();
  });

  it("opens the logging box on this project, with that part first", async () => {
    renderPage({ parts: TWELVE });

    await userEvent.click(strip().getByRole("button", { name: "Log Stitches" }));

    const box = within(await screen.findByRole("dialog", { name: "Log Stitches" }));
    expect(box.queryByText("Project")).not.toBeInTheDocument();
    expect(box.getAllByRole("spinbutton")[0]).toHaveAccessibleName(/March/);
  });

  it("is left off, with the card's line, when no session names an unfinished part", () => {
    renderPage({
      parts: partsNamed(["January", "February"], {
        January: { ...FINISHED, ...stitchedOn("2026-12-10") },
      }),
    });

    expect(screen.queryByText(/last stitched/i)).not.toBeInTheDocument();
    expect(squares()).toHaveLength(2);
  });
});

it("shows a project without parts neither the card nor the strip", () => {
  renderPage({ parts: [], partsExpected: 12 });

  expect(screen.queryByRole("heading", { name: "Parts" })).not.toBeInTheDocument();
  expect(screen.queryByText(/last stitched/i)).not.toBeInTheDocument();
  expect(screen.getAllByRole("heading", { level: 3 })[0]).toHaveTextContent("Stitching Progress");
});
