import type { PartsOut } from "@/lib/utils/parts-out";
import type { ProjectParts, StitchTotal } from "@/lib/utils/size-category";
import type {
  Chart,
  Project,
  Designer,
  Genre,
  Series,
  SupplyBrand,
  Thread,
  ThreadLine,
  Bead,
  SpecialtyItem,
  ProjectThread,
  ProjectBead,
  ProjectSpecialty,
  FabricBrand,
  StorageLocation,
  StitchingApp,
  StitchSession,
} from "@/generated/prisma/client";
import type { DesignerWithStats, DesignerChart } from "@/types/designer";
import type { Fabric } from "@/types/fabric";
import type { GenreWithStats, GenreChart } from "@/types/genre";
import type { SessionPartStitches } from "@/types/session";
import type {
  ChartFileData,
  ChartWithProject,
  PartData,
  ProjectWithRelations,
} from "@/types/chart";
import type { SeriesWithStats, SeriesChart } from "@/types/series";
import type { GalleryCardData } from "@/components/features/gallery/gallery-types";
import type { ProjectSupplies, SupplyRollup } from "@/types/supplies";
import type { SharedPiece } from "@/types/shared-projects";
import type { SkeinLine, SupplyBrandWithLines } from "@/types/supply";
import type { OptionalFocalPoint } from "@/types/focal-point";
import { vi, type Mock } from "vitest";

/**
 * Test data factories for domain objects.
 * Each factory returns a full typed object with sensible defaults.
 * Pass Partial<T> overrides to customize specific fields.
 */

/**
 * Overrides for a type carrying `OptionalFocalPoint`. The focal point is set as a pair
 * or not at all: without this the fixture could express the half-set state
 * (`focalPointX: 42, focalPointY: null`) the union exists to make unrepresentable, and
 * the regression would be provable in the app but invisible in the fixtures.
 */
type FocalPointOverrides<T extends OptionalFocalPoint> = Partial<
  Omit<T, keyof OptionalFocalPoint>
> &
  (OptionalFocalPoint | { focalPointX?: undefined; focalPointY?: undefined });

export function createMockDesigner(overrides?: Partial<Designer>): Designer {
  return {
    id: "d1",
    name: "Test Designer",
    website: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

export function createMockSeries(overrides?: Partial<Series>): Series {
  return {
    id: "series-1",
    name: "Test Series",
    totalCount: null,
    designerId: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

export function createMockSeriesWithStats(overrides?: Partial<SeriesWithStats>): SeriesWithStats {
  return {
    id: "series-1",
    name: "Test Series",
    totalCount: null,
    designers: [],
    notes: null,
    progress: { ownedCount: 0, finishedCount: 0, totalCount: null },
    coverCharts: [],
    ...overrides,
  };
}

/** What `partsOut` says of a SAL of twelve parts of 1,000: three in and finished, then a fourth in. */
export const CAUGHT_UP: PartsOut = { caughtUp: true, count: 3, percent: 100, wholePercent: 25 };
export const FOURTH_PART_IN: PartsOut = {
  caughtUp: false,
  count: 4,
  percent: 75,
  wholePercent: 25,
};

/** What the total's queries read of a project that has no parts. */
export const NO_PARTS = { partsExpected: null, parts: [] } satisfies ProjectParts;

/** A total she typed herself, unless told otherwise. */
export function createMockTotal(count: number, overrides?: Partial<StitchTotal>): StitchTotal {
  return { count, approximate: false, soFar: false, ...overrides };
}

export function createMockSeriesChart(
  overrides: FocalPointOverrides<SeriesChart> = {},
): SeriesChart {
  return {
    id: "chart-1",
    name: "Test Chart",
    designerName: null,
    coverThumbnailUrl: null,
    coverImageUrl: null,
    focalPointX: null,
    focalPointY: null,
    total: createMockTotal(5000),
    status: null,
    stitchesCompleted: 0,
    ...overrides,
  };
}

export function createMockDesignerWithStats(
  overrides?: Partial<DesignerWithStats>,
): DesignerWithStats {
  return {
    id: "d1",
    name: "Test Designer",
    website: null,
    notes: null,
    chartCount: 0,
    ...overrides,
  };
}

export function createMockDesignerChart(
  overrides: FocalPointOverrides<DesignerChart> = {},
): DesignerChart {
  return {
    id: "chart-1",
    name: "Test Chart",
    coverThumbnailUrl: null,
    coverImageUrl: null,
    focalPointX: null,
    focalPointY: null,
    total: createMockTotal(5000),
    status: null,
    stitchesCompleted: 0,
    genres: [],
    ...overrides,
  };
}

export function createMockGenre(overrides?: Partial<Genre>): Genre {
  return {
    id: "g1",
    name: "Test Genre",
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

export function createMockGenreWithStats(overrides?: Partial<GenreWithStats>): GenreWithStats {
  return {
    id: "g1",
    name: "Test Genre",
    chartCount: 0,
    ...overrides,
  };
}

export function createMockGenreChart(overrides: FocalPointOverrides<GenreChart> = {}): GenreChart {
  return {
    id: "chart-1",
    name: "Test Chart",
    coverThumbnailUrl: null,
    focalPointX: null,
    focalPointY: null,
    total: createMockTotal(5000),
    status: null,
    stitchesCompleted: 0,
    ...overrides,
  };
}

export function createMockProject(overrides?: Partial<Project>): Project {
  return {
    id: "proj-1",
    chartId: "chart-1",
    userId: "user-1",
    status: "UNSTARTED",
    startDate: null,
    finishDate: null,
    ffoDate: null,
    finishPhotoUrl: null,
    storageLocationId: null,
    stitchingAppId: null,
    needsOnionSkinning: false,
    wantToStartNext: false,
    kitUpFirst: false,
    preferredStartSeason: null,
    strandCount: 2,
    overCount: 1,
    wastePercent: 20,
    plannedFabricCount: null,
    partsExpected: null,
    partsSumKept: null,
    groupId: null,
    groupJoinedAt: null,
    fabricId: null,
    startingStitches: 0,
    stitchesCompleted: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

export function createMockChart(overrides?: Partial<Chart>): Chart {
  return {
    id: "chart-1",
    name: "Test Chart",
    designerId: null,
    coverImageUrl: null,
    coverThumbnailUrl: null,
    focalPointX: null,
    focalPointY: null,
    stitchCount: 5000,
    stitchCountApproximate: false,
    stitchesWide: 100,
    stitchesHigh: 50,
    isPaperChart: false,
    isFormalKit: false,
    isSAL: false,
    kitColorCount: null,
    dateAdded: new Date(),
    notes: null,
    seriesId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

export function createMockProjectWithRelations(
  overrides?: Partial<ProjectWithRelations>,
): ProjectWithRelations {
  return {
    ...createMockProject(),
    storageLocation: null,
    stitchingApp: null,
    fabric: null,
    parts: [],
    ...overrides,
  };
}

export function createMockPart(overrides?: Partial<PartData>): PartData {
  return {
    id: "part-1",
    name: "January",
    finishedAt: null,
    finishDate: null,
    pictureKey: null,
    thumbnailKey: null,
    sessions: [],
    stitched: 0,
    untracked: 0,
    finishDay: null,
    stitchCount: null,
    stitchesWide: null,
    stitchesHigh: null,
    colourIds: [],
    colourStitches: {},
    ...overrides,
  };
}

export function createMockChartFile(overrides?: Partial<ChartFileData>): ChartFileData {
  const filename = overrides?.filename ?? "pattern.pdf";
  return {
    id: "file-1",
    url: `files/chart-1/${filename}`,
    filename,
    mimeType: "application/pdf",
    fileSize: 5000,
    label: null,
    notes: null,
    createdAt: new Date("2026-12-01T10:00:00Z"),
    partId: null,
    ...overrides,
  };
}

export function createMockChartWithRelations(
  overrides?: Partial<Chart> & {
    project?: Partial<ProjectWithRelations> | null;
    designer?: Partial<Designer> | null;
    series?: ChartWithProject["series"];
    genres?: Genre[];
  },
): ChartWithProject {
  const { project, designer, series, genres, ...chartOverrides } = overrides ?? {};
  const chart = createMockChart(chartOverrides);

  return {
    ...chart,
    project:
      project === null ? null : createMockProjectWithRelations({ chartId: chart.id, ...project }),
    designer: designer === undefined || designer === null ? null : createMockDesigner(designer),
    series: series ?? null,
    genres: genres ?? [],
    files: [],
  };
}

export function createMockSupplyBrand(overrides?: Partial<SupplyBrand>): SupplyBrand {
  return {
    id: "brand-1",
    name: "DMC",
    website: "https://www.dmc.com",
    supplyType: "THREAD",
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

/** A brand as the supply forms read it, with its thread lines: none unless given. */
export function createMockSupplyBrandWithLines(
  overrides?: Partial<SupplyBrandWithLines>,
): SupplyBrandWithLines {
  return { ...createMockSupplyBrand(overrides), threadLines: overrides?.threadLines ?? [] };
}

/** What the calculator reads of a line: DMC's, 8 m of six-strand floss cut at 24 inches (THR-008, THR-016). */
export const DMC_LINE: SkeinLine = {
  skeinLengthMm: 8000,
  strandStructure: "SIX_STRAND",
  cutLengthInches: 24,
};

/** A line with nothing recorded, so its need is unknown (THR-011). */
export const UNKNOWN_LINE: SkeinLine = {
  skeinLengthMm: null,
  strandStructure: null,
  cutLengthInches: null,
};

/** A 10 m line used whole and cut at 15 inches: made-up figures no other fixture shares. */
export const USED_WHOLE_10M_LINE: SkeinLine = {
  skeinLengthMm: 10000,
  strandStructure: "USED_WHOLE",
  cutLengthInches: 15,
};

/** DMC's unnamed line by default: 8 m of six-strand floss cut at 24 inches (THR-008, THR-016), its name blank. */
export function createMockThreadLine(overrides?: Partial<ThreadLine>): ThreadLine {
  return {
    id: "line-1",
    brandId: "brand-1",
    name: "",
    ...DMC_LINE,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

export function createMockThread(overrides?: Partial<Thread>): Thread {
  return {
    id: "thread-1",
    brandId: "brand-1",
    lineId: "line-1",
    colorCode: "310",
    colorName: "Black",
    hexColor: "#000000",
    colorFamily: "BLACK",
    discontinued: false,
    substituteNote: null,
    fromCatalogue: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

export function createMockBead(overrides?: Partial<Bead>): Bead {
  return {
    id: "bead-1",
    brandId: "brand-1",
    productCode: "00123",
    colorName: "Red",
    hexColor: "#FF0000",
    colorFamily: "RED",
    line: null,
    discontinued: false,
    substituteNote: null,
    fromCatalogue: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

export function createMockSpecialtyItem(overrides?: Partial<SpecialtyItem>): SpecialtyItem {
  return {
    id: "specialty-1",
    brandId: "brand-1",
    productCode: "K001",
    colorName: "Gold Braid",
    description: "Metallic braid",
    hexColor: "#FFD700",
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

export function createMockProjectThread(overrides?: Partial<ProjectThread>): ProjectThread {
  return {
    id: "pt-1",
    projectId: "proj-1",
    threadId: "thread-1",
    stitchCount: 0,
    quantityRequired: 1,
    quantityAcquired: 0,
    isNeedOverridden: false,
    notInUse: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

/**
 * What reworking a project's calculated needs reads: the default settings, no fabric, and one
 * 20,000-stitch line of DMC on its saved figure, which is 13 skeins at 14-count and 10 at 18.
 */
export function createMockProjectForNeeds(
  overrides?: Partial<{
    strandCount: number;
    overCount: number;
    wastePercent: number;
    plannedFabricCount: number | null;
    fabric: { count: number } | null;
    projectThreads: {
      id: string;
      stitchCount: number;
      quantityRequired: number | null;
      thread: { line: ReturnType<typeof createMockThreadLine> };
    }[];
  }>,
) {
  return {
    strandCount: 2,
    overCount: 1,
    wastePercent: 20,
    plannedFabricCount: null,
    fabric: null,
    projectThreads: [
      {
        id: "pt-1",
        stitchCount: 20000,
        quantityRequired: 13,
        thread: { line: createMockThreadLine() },
      },
    ],
    ...overrides,
  };
}

/**
 * A transaction client of its own for a write that reworks needs, so a test can tell a read made
 * inside the transaction from one made outside it. `tx` is passed to `mockTransaction`.
 */
export function createNeedsReworkTx(project = createMockProjectForNeeds()) {
  return {
    project: {
      findUnique: vi.fn().mockResolvedValue(project),
      update: vi.fn(),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    projectThread: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    $queryRaw: vi.fn(),
  };
}

/** Fails unless `write` ran first, and the rework then read the project through its own client. */
export function expectReworkAfter(
  write: { mock: { invocationCallOrder: number[] } },
  tx: ReturnType<typeof createNeedsReworkTx>,
) {
  const [written] = write.mock.invocationCallOrder;
  const [read] = tx.project.findUnique.mock.invocationCallOrder;
  expect(written).toBeDefined();
  expect(read).toBeDefined();
  expect(written).toBeLessThan(read);
}

export function createMockProjectBead(overrides?: Partial<ProjectBead>): ProjectBead {
  return {
    id: "pb-1",
    projectId: "proj-1",
    beadId: "bead-1",
    quantityRequired: 1,
    quantityAcquired: 0,
    notInUse: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

export function createMockProjectSpecialty(
  overrides?: Partial<ProjectSpecialty>,
): ProjectSpecialty {
  return {
    id: "ps-1",
    projectId: "proj-1",
    specialtyItemId: "specialty-1",
    quantityRequired: 1,
    quantityAcquired: 0,
    notInUse: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

export function createMockFabricBrand(overrides?: Partial<FabricBrand>): FabricBrand {
  return {
    id: "fb-1",
    name: "Zweigart",
    website: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

export function createMockFabric(overrides?: Partial<Fabric>): Fabric {
  return {
    id: "fabric-1",
    name: "White Aida 14ct",
    brandId: "fb-1",
    photoUrl: null,
    count: 14,
    type: "Aida",
    colorFamily: "White",
    colorType: "White",
    shortestEdgeInches: 18,
    longestEdgeInches: 24,
    needToBuy: false,
    linkedProjects: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

export function createMockSharedPiece(overrides?: Partial<SharedPiece>): SharedPiece {
  return {
    id: "fabric-1",
    name: "Antique White",
    brand: "Zweigart",
    count: 28,
    type: "Evenweave",
    shortestEdgeInches: 18,
    longestEdgeInches: 27,
    projects: [],
    ...overrides,
  };
}

export function createMockStorageLocation(overrides?: Partial<StorageLocation>): StorageLocation {
  return {
    id: "sl-1",
    name: "Project Bin A",
    description: null,
    userId: "user-1",
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

export function createMockStitchingApp(overrides?: Partial<StitchingApp>): StitchingApp {
  return {
    id: "sa-1",
    name: "Markup R-XP",
    description: null,
    userId: "user-1",
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

export function createMockGalleryCard(
  overrides: FocalPointOverrides<GalleryCardData> = {},
): GalleryCardData {
  return {
    chartId: "chart-1",
    projectId: "proj-1",
    name: "Test Project",
    designerName: "Test Designer",
    coverImageUrl: null,
    coverThumbnailUrl: null,
    focalPointX: null,
    focalPointY: null,
    status: "UNSTARTED",
    statusGroup: "unstarted",
    wantToStartNext: false,
    kitUpFirst: false,
    canKitUpFirst: false,
    genres: [],
    sizeCategory: "Medium",
    stitchCount: 10000,
    stitchCountApproximate: false,
    stitchesCompleted: 0,
    progressPercent: 0,
    fabricStatus: "needed",
    threadStatus: "needed",
    beadsStatus: "needed",
    specialtyStatus: "needed",
    threadColourCount: 0,
    beadTypeCount: 0,
    specialtyItemCount: 0,
    partsLine: null,
    partsOut: null,
    finishDate: null,
    ffoDate: null,
    hasDigitalCopy: false,
    seriesId: null,
    seriesName: null,
    sharedProjectsName: null,
    dateAdded: new Date("2026-01-15"),
    ...overrides,
  };
}

/** `quantityRequired: null` is a thread line whose need cannot be worked out (THR-011). */
type SupplyRow = { quantityRequired: number | null; quantityAcquired: number };
type KnownSupplyRow = { quantityRequired: number; quantityAcquired: number };

const hasKnownNeed = (r: SupplyRow): r is KnownSupplyRow => r.quantityRequired !== null;

/**
 * The rollup a list of junction rows stands for, stated the way the JS pass stated it before the
 * arithmetic moved into SQL. Tests name the rows they mean and this names what the kitting rule
 * said about them — independently of the query that now produces the same figures.
 *
 * Each row is one line whatever it needs, and a part-bought one counts in proportion (KIT-005). An
 * unknown need adds nothing to `inHand` (KIT-007) and, being still to buy, is never fulfilled.
 */
export function createSupplyRollup(rows: SupplyRow[]): SupplyRollup {
  const known = rows.filter(hasKnownNeed);

  return {
    count: rows.length,
    inHand: known.reduce((sum, r) => sum + Math.min(r.quantityAcquired / r.quantityRequired, 1), 0),
    unknown: rows.length - known.length,
    allFulfilled: rows.every((r) => hasKnownNeed(r) && r.quantityAcquired >= r.quantityRequired),
    anyAcquired: rows.some((r) => r.quantityAcquired > 0),
  };
}

export function createProjectSupplies(
  rows: { threads?: SupplyRow[]; beads?: SupplyRow[]; specialty?: SupplyRow[] } = {},
): ProjectSupplies {
  return {
    threads: createSupplyRollup(rows.threads ?? []),
    beads: createSupplyRollup(rows.beads ?? []),
    specialty: createSupplyRollup(rows.specialty ?? []),
  };
}

type SupplyRowsByProject = Array<{
  projectId: string;
  threads?: SupplyRow[];
  beads?: SupplyRow[];
  specialty?: SupplyRow[];
}>;

type SupplyGroupRow =
  | {
      projectId: string;
      _count: { _all: number; quantityRequired?: number };
      _max: { quantityAcquired: number };
    }
  | {
      projectId: string;
      quantityRequired: number;
      _count: { _all: number };
      _sum: { quantityAcquired: number };
    };

/**
 * Answers the group reads `summariseProjectSupplies` makes, from plain junction rows: a test
 * states the rows it means and the aggregates are derived, rather than hand-typed from the code
 * they are meant to check.
 *
 * Each read is answered with the aggregate shape that read actually asks for — the shortfall read
 * gets one group per need and nothing else, and a column count only when it is asked for — so
 * production code that reads a field it never selected fails here instead of passing on a
 * too-generous mock.
 *
 * A null need is answered the way Postgres answers it: no comparison with it is true, so it is
 * never in a shortfall group; and `COUNT(quantityRequired)` skips it, which is how the totals read
 * finds the unknown lines. The mock does not read `by`: a test asserts that on the call itself.
 */
export function mockProjectSupplyGroups(
  mockPrisma: MockPrisma,
  projects: SupplyRowsByProject,
): void {
  const answer =
    (pick: (project: SupplyRowsByProject[number]) => SupplyRow[] | undefined) =>
    (args: { where?: { quantityAcquired?: unknown }; _count?: { quantityRequired?: boolean } }) => {
      const shortfallRead = args?.where?.quantityAcquired !== undefined;
      const countsNeedColumn = args?._count?.quantityRequired === true;

      return Promise.resolve(
        projects.flatMap((project): SupplyGroupRow[] => {
          const all = pick(project) ?? [];
          if (all.length === 0) return [];
          const known = all.filter(hasKnownNeed);

          if (shortfallRead) {
            const short = known.filter((r) => r.quantityAcquired < r.quantityRequired);
            return [...new Set(short.map((r) => r.quantityRequired))].map((need) => {
              const group = short.filter((r) => r.quantityRequired === need);
              return {
                projectId: project.projectId,
                quantityRequired: need,
                _count: { _all: group.length },
                _sum: { quantityAcquired: group.reduce((sum, r) => sum + r.quantityAcquired, 0) },
              };
            });
          }

          return [
            {
              projectId: project.projectId,
              _count: {
                _all: all.length,
                ...(countsNeedColumn ? { quantityRequired: known.length } : {}),
              },
              _max: { quantityAcquired: Math.max(...all.map((r) => r.quantityAcquired)) },
            },
          ];
        }),
      );
    };

  mockPrisma.projectThread.groupBy.mockImplementation(answer((p) => p.threads));
  // The read for lines whose need is only so far: these rows stand for none, as they name no parts
  mockPrisma.projectThread.findMany.mockResolvedValue([]);
  mockPrisma.projectBead.groupBy.mockImplementation(answer((p) => p.beads));
  mockPrisma.projectSpecialty.groupBy.mockImplementation(answer((p) => p.specialty));
}

type StitchSessionWithParts = StitchSession & { parts: SessionPartStitches[] };

export function createMockStitchSession(
  overrides?: Partial<StitchSessionWithParts>,
): StitchSessionWithParts {
  return {
    id: "session-1",
    projectId: "project-1",
    date: new Date("2026-04-10"),
    stitchCount: 150,
    timeSpentMinutes: 60,
    photoKey: null,
    parts: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

/**
 * What the mock answers when a project's progress is worked out again (`writeThenRecalculate`) and
 * the test says nothing of it: no session logged, nothing stitched. Given to `vi.fn` itself, so a
 * reset between tests puts them back.
 */
const nothingLogged = async () => ({ _sum: { stitchCount: null } });
const noProgress = async () => ({ stitchesCompleted: 0 });

/** A conditional write that found its row. */
const oneRow = async () => ({ count: 1 });

/**
 * Creates a mock Prisma client object for use inside vi.mock("@/lib/db") factories.
 * Returns an object matching the prisma client shape used in server actions.
 */
export function createMockPrisma() {
  const mockPrisma = {
    chart: {
      create: vi.fn(),
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
      groupBy: vi.fn(),
      aggregate: vi.fn(),
    },
    project: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(noProgress) as Mock,
      updateMany: vi.fn(oneRow) as Mock,
      count: vi.fn(),
      aggregate: vi.fn(),
      groupBy: vi.fn(),
    },
    projectGroup: { findMany: vi.fn().mockResolvedValue([]) },
    projectPart: {
      aggregate: vi.fn(),
      createMany: vi.fn(),
      findUnique: vi.fn(),
      findUniqueOrThrow: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
      count: vi.fn(),
      delete: vi.fn(),
    },
    projectPartThread: {
      createMany: vi.fn(),
      updateMany: vi.fn(),
      deleteMany: vi.fn(),
      findMany: vi.fn().mockResolvedValue([]),
      groupBy: vi.fn().mockResolvedValue([]),
    },
    projectPartBead: { createMany: vi.fn(), deleteMany: vi.fn(), findMany: vi.fn() },
    projectPartSpecialty: { createMany: vi.fn(), deleteMany: vi.fn(), findMany: vi.fn() },
    designer: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    series: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    genre: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    supplyBrand: {
      create: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      upsert: vi.fn(),
    },
    threadLine: {
      create: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      upsert: vi.fn(),
    },
    thread: {
      count: vi.fn(),
      create: vi.fn(),
      createMany: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
      delete: vi.fn(),
      upsert: vi.fn(),
    },
    bead: {
      count: vi.fn(),
      create: vi.fn(),
      createMany: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
      delete: vi.fn(),
      upsert: vi.fn(),
    },
    specialtyItem: {
      count: vi.fn(),
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      upsert: vi.fn(),
    },
    projectThread: {
      create: vi.fn(),
      createMany: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
      delete: vi.fn(),
      upsert: vi.fn(),
      groupBy: vi.fn(),
      // Prisma exposes a model's column references at `prisma.<model>.fields`; a same-row
      // comparison (quantityAcquired < quantityRequired) is written with one, so the mock
      // carries them too or the query cannot be built under test.
      fields: {
        quantityRequired: "ProjectThread.quantityRequired",
        quantityAcquired: "ProjectThread.quantityAcquired",
      },
    },
    projectBead: {
      create: vi.fn(),
      createMany: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      upsert: vi.fn(),
      groupBy: vi.fn(),
      fields: {
        quantityRequired: "ProjectBead.quantityRequired",
        quantityAcquired: "ProjectBead.quantityAcquired",
      },
    },
    projectSpecialty: {
      create: vi.fn(),
      createMany: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      upsert: vi.fn(),
      groupBy: vi.fn(),
      fields: {
        quantityRequired: "ProjectSpecialty.quantityRequired",
        quantityAcquired: "ProjectSpecialty.quantityAcquired",
      },
    },
    fabricBrand: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      upsert: vi.fn(),
    },
    fabric: {
      create: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      upsert: vi.fn(),
    },
    storageLocation: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
      delete: vi.fn(),
    },
    stitchingApp: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
      delete: vi.fn(),
    },
    stitchSession: {
      create: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      aggregate: vi.fn(nothingLogged) as Mock,
      groupBy: vi.fn(),
      count: vi.fn(),
    },
    stitchSessionPart: { createMany: vi.fn(), deleteMany: vi.fn() },
    chartFile: {
      create: vi.fn(),
      createMany: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
      delete: vi.fn(),
    },
    $transaction: vi.fn(),
    $queryRaw: vi.fn(),
  };

  // Default $transaction handles both callback and array forms
  mockPrisma.$transaction.mockImplementation((fn: unknown) =>
    typeof fn === "function"
      ? (fn as (tx: typeof mockPrisma) => unknown)(mockPrisma)
      : Promise.all(fn as Promise<unknown>[]),
  );

  return mockPrisma;
}

/**
 * Override $transaction for one call with a custom tx-client scope.
 * Replaces the 7-line mockImplementationOnce boilerplate.
 */
export type MockPrisma = ReturnType<typeof createMockPrisma>;

export function mockTransaction(
  mockPrisma: MockPrisma,
  overrides: Partial<{ [K in keyof MockPrisma]: Partial<MockPrisma[K]> }>,
) {
  mockPrisma.$transaction.mockImplementationOnce(async (cb: (tx: unknown) => unknown) =>
    cb(overrides),
  );
}

/**
 * Narrows a server action result to the success branch.
 * Throws if the result is a failure, preventing vacuous assertions.
 */
export function assertSuccess<T extends { success: boolean }>(
  result: T,
): asserts result is T & { success: true } {
  if (!result.success) {
    throw new Error(`Expected success result but got failure: ${JSON.stringify(result)}`);
  }
}

/**
 * Narrows a server action result to the failure branch.
 * Throws if the result is a success, preventing vacuous assertions.
 */
export function assertFailure<T extends { success: boolean }>(
  result: T,
): asserts result is T & { success: false } {
  if (result.success) {
    throw new Error(`Expected failure result but got success: ${JSON.stringify(result)}`);
  }
}

/**
 * A payload the action's own parameter type could not describe.
 *
 * Server actions now type their input from the schema, so the app's callers get
 * a compile-time contract — but action ids are global, and a hand-made POST can
 * still put anything in the body. That is precisely what the runtime `.parse()`
 * defends against, and a test proving the defence has to be able to send the
 * payload the type forbids. Use this at those call sites only, so the cast is
 * named and greppable rather than an anonymous `as`.
 */
export function unvalidatedPayload<T>(payload: unknown): T {
  return payload as T;
}
