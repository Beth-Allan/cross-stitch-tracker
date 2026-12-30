import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startStatsDatabase, type StatsDatabase } from "@/__tests__/stats-database";
import { assertSuccess } from "@/__tests__/mocks";
import type { ChartFormInput } from "@/lib/validations/chart";

/**
 * Stitches done before the app, on the real database: the chart form writes them, and the project's
 * progress is worked out from them together with its sessions and finished parts.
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
  unstable_cache: (query: () => unknown) => query,
}));

const { createChart, createChartWithSupplies, getChart, updateChart } =
  await import("@/lib/actions/chart-actions");
const { createSession, getProjectSessionStats } = await import("@/lib/actions/session-actions");
const { addPart, finishParts } = await import("@/lib/actions/part-actions");
const { getMainDashboardData } = await import("@/lib/actions/dashboard-actions");
const { getHeroStats, getPersonalBests } = await import("@/lib/queries/stats");
const { getProjectCompletionEstimate } = await import("@/lib/queries/stats/completion-estimates");
const { getTodayCalendarDate } = await import("@/lib/queries/stats/timezone");

beforeAll(async () => {
  database = await startStatsDatabase();
}, 60_000);

beforeEach(() => database.reset());

afterAll(() => database?.close(), 60_000);

const chartForm = (startingStitches: number): ChartFormInput => ({
  chart: { name: "Winter Sampler", stitchCount: 12_000 },
  project: { status: "IN_PROGRESS", startingStitches },
});

async function newProject(startingStitches: number) {
  const created = await createChart(chartForm(startingStitches));
  assertSuccess(created);
  return { chartId: created.chartId, projectId: await projectIdOf(created.chartId) };
}

async function projectIdOf(chartId: string) {
  return (await database.prisma.project.findUniqueOrThrow({ where: { chartId } })).id;
}

async function saveStarting(chartId: string, startingStitches: number) {
  assertSuccess(await updateChart(chartId, chartForm(startingStitches)));
}

/** Both figures as the project's own page reads them. */
async function shown(chartId: string) {
  const { startingStitches, stitchesCompleted } = (await getChart(chartId))!.project!;
  return { startingStitches, stitchesCompleted };
}

describe("a new chart", () => {
  it("shows its starting stitches as progress at once", async () => {
    const { chartId } = await newProject(3000);

    expect(await shown(chartId)).toEqual({ startingStitches: 3000, stitchesCompleted: 3000 });
  });

  it("does so when it is created with supplies too", async () => {
    const created = await createChartWithSupplies(chartForm(3000), {});
    assertSuccess(created);

    expect(await shown(created.chartId)).toEqual({
      startingStitches: 3000,
      stitchesCompleted: 3000,
    });
  });
});

describe("an edited chart", () => {
  it("adds its starting stitches to what its sessions logged, at once", async () => {
    const { chartId, projectId } = await newProject(0);
    assertSuccess(await createSession({ projectId, date: "2026-03-10", stitchCount: 500 }));

    await saveStarting(chartId, 3000);

    expect(await shown(chartId)).toEqual({ startingStitches: 3000, stitchesCompleted: 3500 });
  });

  it("follows the number down, and back to nothing", async () => {
    const { chartId, projectId } = await newProject(3000);
    assertSuccess(await createSession({ projectId, date: "2026-03-10", stitchCount: 500 }));

    await saveStarting(chartId, 1000);
    expect(await shown(chartId)).toEqual({ startingStitches: 1000, stitchesCompleted: 1500 });

    await saveStarting(chartId, 0);
    expect(await shown(chartId)).toEqual({ startingStitches: 0, stitchesCompleted: 500 });
  });

  it("never counts them twice with finished parts", async () => {
    const { chartId, projectId } = await newProject(0);
    for (const name of ["January", "February", "March"]) {
      assertSuccess(await addPart(projectId, { name, stitchCount: 1000 }));
    }
    const parts = await database.prisma.projectPart.findMany({ where: { projectId } });
    assertSuccess(
      await finishParts(projectId, { partIds: parts.map(({ id }) => id), finishDate: null }),
    );
    expect((await shown(chartId)).stitchesCompleted).toBe(3000);

    await saveStarting(chartId, 3000);

    expect(await shown(chartId)).toEqual({ startingStitches: 3000, stitchesCompleted: 3000 });
  });
});

describe("the figures", () => {
  it("counts them in Total Stitches, and leaves averages and everything tied to a day alone", async () => {
    const { chartId, projectId } = await newProject(0);
    const today = getTodayCalendarDate("America/Edmonton");
    for (const stitchCount of [100, 200, 200]) {
      assertSuccess(await createSession({ projectId, date: today, stitchCount }));
    }
    const statsBefore = await getProjectSessionStats(projectId);
    assertSuccess(statsBefore);
    expect(statsBefore.stats).toMatchObject({ totalStitches: 500, avgPerSession: 167 });
    const bestsBefore = await getPersonalBests("user-1", "all");
    const heroBefore = await getHeroStats("user-1");

    await saveStarting(chartId, 3000);

    expect((await getMainDashboardData()).collectionStats.totalStitchesCompleted).toBe(3500);
    expect(await getProjectSessionStats(projectId)).toEqual(statsBefore);
    expect(await getProjectCompletionEstimate("user-1", projectId)).toMatchObject({
      stitchesCompleted: 3500,
      avgPerDay: 500,
    });
    expect(await getPersonalBests("user-1", "all")).toEqual(bestsBefore);
    expect(await getHeroStats("user-1")).toEqual({ ...heroBefore, untrackedStitches: 3000 });
  });
});
