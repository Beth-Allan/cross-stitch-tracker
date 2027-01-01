import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startStatsDatabase, type StatsDatabase } from "@/__tests__/stats-database";
import { DMC_LINE } from "@/__tests__/mocks";
import {
  coloursInUse,
  suppliesToKit,
} from "@/components/features/charts/project-detail/part-colours";
import { transformToGalleryCard } from "@/components/features/gallery/gallery-utils";
import { areSuppliesReady } from "@/lib/utils/kitting";

/**
 * How kitted a shared project reads: its own ticked lines, each judged by what all the projects
 * need and have of it. Through the real actions and a real database, because the lines and the
 * shared figures come from separate reads.
 *
 * Sugar Skull is the project looked at, and Guitar the one it shares with. Every need is typed on
 * its project, so a shared need is the two added up.
 */

let database: StatsDatabase;

vi.mock("@/lib/auth", () => ({
  auth: vi.fn().mockResolvedValue({ user: { id: "user-1", name: "Test", email: "test@test.com" } }),
}));
vi.mock("@/lib/db", () => ({
  get prisma() {
    return database.prisma;
  },
}));
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
  unstable_cache: (read: () => unknown) => read,
}));

const { getChart, getChartsForGallery } = await import("@/lib/actions/chart-actions");
const { getWhatsNextProjects } = await import("@/lib/actions/pattern-dive-actions");
const { getProjectSupplies } = await import("@/lib/actions/supply-actions");
const { summariseProjectSupplies } = await import("@/lib/queries/project-supplies");
const { getSharedSupplyList } = await import("@/lib/queries/shared-supply-list");

const CODES = ["310", "321", "436", "666", "712"] as const;
type Code = (typeof CODES)[number];

const threadIds = {} as Record<Code, string>;
let beadId: string;
let charmId: string;
let fabricBrandId: string;

beforeAll(async () => {
  database = await startStatsDatabase();
  const { prisma } = database;
  const dmc = await prisma.supplyBrand.create({
    data: { name: "DMC", supplyType: "THREAD", threadLines: { create: DMC_LINE } },
    include: { threadLines: true },
  });
  for (const colorCode of CODES) {
    const thread = await prisma.thread.create({
      data: { brandId: dmc.id, lineId: dmc.threadLines[0].id, colorCode, colorName: colorCode },
    });
    threadIds[colorCode] = thread.id;
  }
  const bead = await prisma.bead.create({
    data: {
      productCode: "00123",
      colorName: "Cream",
      brand: { create: { name: "Mill Hill", supplyType: "BEAD" } },
    },
  });
  const charm = await prisma.specialtyItem.create({
    data: {
      productCode: "002",
      colorName: "Gold",
      hexColor: "#d4af37",
      brand: { create: { name: "Charms Co", supplyType: "SPECIALTY" } },
    },
  });
  beadId = bead.id;
  charmId = charm.id;
  fabricBrandId = (await prisma.fabricBrand.create({ data: { name: "Zweigart" } })).id;
}, 60_000);

beforeEach(() => database.reset());

afterAll(() => database?.close(), 60_000);

interface Line {
  need?: number | null;
  have?: number;
  notInUse?: boolean;
}

interface Lines {
  threads?: Partial<Record<Code, Line>>;
  bead?: Line;
  charm?: Line;
}

const row = ({ need = 1, have = 0, notInUse = false }: Line) => ({
  quantityRequired: need,
  quantityAcquired: have,
  notInUse,
});
const packs = (line: Line) => ({ ...row(line), quantityRequired: line.need ?? 1 });

async function project(name: string, { threads = {}, bead, charm }: Lines, groupId?: string) {
  const { prisma } = database;
  const { id: chartId, project } = await prisma.chart.create({
    data: {
      name,
      project: {
        create: {
          userId: "user-1",
          // Listed on What's Next whatever its percentage, so that the figure can be read
          wantToStartNext: true,
          projectThreads: {
            create: Object.entries(threads).map(([code, line]) => ({
              threadId: threadIds[code as Code],
              isNeedOverridden: line.need !== null,
              ...row(line),
            })),
          },
          projectBeads: { create: bead ? [{ beadId, ...packs(bead) }] : [] },
          projectSpecialty: {
            create: charm ? [{ specialtyItemId: charmId, ...packs(charm) }] : [],
          },
        },
      },
    },
    include: { project: true },
  });
  const projectId = project!.id;
  if (groupId) {
    await prisma.project.update({
      where: { id: projectId },
      data: { groupId, groupJoinedAt: new Date(1_000) },
    });
  }
  await prisma.fabric.create({
    data: {
      name: "Aida",
      brandId: fabricBrandId,
      count: 14,
      type: "Aida",
      colorFamily: "White",
      colorType: "White",
      linkedProjects: { connect: { id: projectId } },
    },
  });
  return { chartId, projectId };
}

async function sharing(sugarSkull: Lines, guitar: Lines) {
  const { id: groupId } = await database.prisma.projectGroup.create({
    data: { userId: "user-1", name: "Trio" },
  });
  const made = await project("Sugar Skull", sugarSkull, groupId);
  await project("Guitar", guitar, groupId);
  return { groupId, ...made };
}

/** What each screen says of how kitted Sugar Skull is; the shopping page switches with its list. */
async function marks({ groupId, chartId, projectId }: Awaited<ReturnType<typeof sharing>>) {
  const named = <T extends { name: string }>(charts: T[]) =>
    charts.find(({ name }) => name === "Sugar Skull")!;
  const next = (await getWhatsNextProjects()).find((each) => each.chartId === chartId)!;
  const card = transformToGalleryCard(named(await getChartsForGallery()), {});
  const chart = (await getChart(chartId))!;
  const { supplies } = coloursInUse(await getProjectSupplies(projectId), chart.project!.parts);
  const shared = await getSharedSupplyList("user-1", groupId);

  return {
    percent: next.kittingPercent,
    threads: card.threadStatus,
    beads: card.beadsStatus,
    specialty: card.specialtyStatus,
    isTicked: areSuppliesReady(suppliesToKit(supplies, chart.project!, shared), false),
    offersKitUpFirst: [next.canKitUpFirst, card.canKitUpFirst],
  };
}

/** Two colours fully in hand between the projects, whoever holds them, and two with nothing. */
const SUGAR_SKULL = {
  "310": {},
  "321": { have: 2 },
  "436": {},
  "666": {},
} satisfies Lines["threads"];
const GUITAR = {
  "310": { have: 2 },
  "321": {},
  "436": {},
  "666": {},
} satisfies Lines["threads"];

describe("a shared project with its fabric and four colours", () => {
  it("counts a colour as in hand when the projects have enough of it between them", async () => {
    const trio = await sharing({ threads: SUGAR_SKULL }, { threads: GUITAR });

    // The fabric and two of the four: 3 of 5
    expect(await marks(trio)).toMatchObject({
      percent: 60,
      threads: "partial",
      isTicked: false,
      offersKitUpFirst: [true, true],
    });
  });

  it("counts nothing for a colour another project's line makes unknown, whatever is bought", async () => {
    const trio = await sharing(
      { threads: SUGAR_SKULL },
      { threads: { ...GUITAR, "666": { need: null, have: 2 } } },
    );

    expect((await marks(trio)).percent).toBe(60);
  });

  it("counts a colour with more in hand than they need as one", async () => {
    // Guitar does not use 310, so they need 1 of it, and its 3 skeins are still theirs
    const trio = await sharing(
      { threads: SUGAR_SKULL },
      { threads: { ...GUITAR, "310": { have: 3, notInUse: true } } },
    );

    expect((await marks(trio)).percent).toBe(60);
  });

  it.each<[string, Lines["threads"], Lines["threads"]]>([
    ["two in hand and two with nothing", SUGAR_SKULL, GUITAR],
    ["one of unknown need", SUGAR_SKULL, { ...GUITAR, "666": { need: null, have: 2 } }],
    [
      "one with more than they need",
      SUGAR_SKULL,
      { ...GUITAR, "310": { have: 3, notInUse: true } },
    ],
  ])("is not changed by a fifth colour it does not use, with %s", async (_, own, others) => {
    const trio = await sharing(
      { threads: { ...own, "712": { notInUse: true } } },
      { threads: { ...others, "712": { need: 4 } } },
    );

    expect((await marks(trio)).percent).toBe(60);
  });

  it("counts a part-bought colour in proportion to what they all need", async () => {
    // 1 of the 2 they need: 3.5 of 5
    const trio = await sharing(
      { threads: { ...SUGAR_SKULL, "436": { have: 1 } } },
      { threads: GUITAR },
    );

    expect((await marks(trio)).percent).toBe(70);
  });
});

describe("the marks of a shared project", () => {
  it("are all ready once the projects have everything it uses, whoever holds it", async () => {
    const trio = await sharing(
      { threads: { "310": {} }, bead: {}, charm: {} },
      { threads: { "310": { have: 2 } }, bead: { have: 2 }, charm: { have: 2 } },
    );

    expect(await marks(trio)).toEqual({
      percent: 100,
      threads: "fulfilled",
      beads: "fulfilled",
      specialty: "fulfilled",
      isTicked: true,
      offersKitUpFirst: [false, false],
    });
  });

  it("all wait for what another project still needs, though its own share is in hand", async () => {
    // Each kind is 1 of the 2 they need, and the fabric: 2.5 of 4, which is 62.5 and rounds up
    const trio = await sharing(
      { threads: { "310": { have: 1 } }, bead: { have: 1 }, charm: { have: 1 } },
      { threads: { "310": {} }, bead: {}, charm: {} },
    );

    expect(await marks(trio)).toEqual({
      percent: 63,
      threads: "partial",
      beads: "partial",
      specialty: "partial",
      isTicked: false,
      offersKitUpFirst: [true, true],
    });
  });

  it("go by the need she typed for them all", async () => {
    const trio = await sharing({ threads: { "310": {} } }, { threads: { "310": { have: 1 } } });
    await database.prisma.projectGroupThread.create({
      data: { groupId: trio.groupId, threadId: threadIds["310"], typedNeed: 1, workedOutNeed: 2 },
    });

    expect(await marks(trio)).toMatchObject({ percent: 100, threads: "fulfilled", isTicked: true });
  });
});

describe("what the shared figures leave alone", () => {
  it("is a project that shares nothing, with the same colours", async () => {
    await sharing({ threads: SUGAR_SKULL }, { threads: GUITAR });
    const { chartId } = await project("Sampler", { threads: SUGAR_SKULL });

    const sampler = (await getWhatsNextProjects()).find((each) => each.chartId === chartId);

    // Its fabric and its own red: 2 of 5
    expect(sampler?.kittingPercent).toBe(40);
  });

  it("is another user's shared projects", async () => {
    const trio = await sharing({ threads: SUGAR_SKULL }, { threads: GUITAR });

    const summary = await summariseProjectSupplies({ userId: "user-2" });

    expect(summary.has(trio.projectId)).toBe(false);
  });
});
