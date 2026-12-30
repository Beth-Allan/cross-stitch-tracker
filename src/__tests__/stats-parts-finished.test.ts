import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startStatsDatabase, type StatsDatabase } from "@/__tests__/stats-database";
import { assertSuccess } from "@/__tests__/mocks";

/**
 * The Stats page's finished parts and untracked stitches, on the real database: both come from rows
 * other actions write, so a mocked client could not show that they agree with the dashboards.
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

const { createChart } = await import("@/lib/actions/chart-actions");
const { createSession } = await import("@/lib/actions/session-actions");
const { addPart, finishPart, undoFinishPart } = await import("@/lib/actions/part-actions");
const { getMainDashboardData } = await import("@/lib/actions/dashboard-actions");
const { getProjectDashboardData } = await import("@/lib/actions/project-dashboard-actions");
const { getHeroStats, getPaceMetrics } = await import("@/lib/queries/stats");
const { getTodayCalendarDate } = await import("@/lib/queries/stats/timezone");

beforeAll(async () => {
  database = await startStatsDatabase();
}, 60_000);

beforeEach(() => database.reset());

afterAll(() => database?.close(), 60_000);

const today = getTodayCalendarDate("America/Edmonton");
const thisYear = Number(today.slice(0, 4));

async function newProject({
  startingStitches = 0,
  status = "IN_PROGRESS" as "IN_PROGRESS" | "FINISHED",
} = {}) {
  const created = await createChart({
    chart: { name: "Twelve Months", stitchCount: 60_000 },
    project: { status, startingStitches },
  });
  assertSuccess(created);
  const { id } = await database.prisma.project.findUniqueOrThrow({
    where: { chartId: created.chartId },
  });
  return id;
}

async function newPart(projectId: string, name: string) {
  assertSuccess(await addPart(projectId, { name, stitchCount: 1000 }));
  const part = await database.prisma.projectPart.findFirstOrThrow({ where: { projectId, name } });
  return part.id;
}

async function newFinishedPart(projectId: string, name: string, finishDate: string | null) {
  const partId = await newPart(projectId, name);
  assertSuccess(await finishPart(projectId, partId, { finishDate }));
  return partId;
}

describe("parts finished", () => {
  it("counts every finished part for all time, and this year's by the date she gave", async () => {
    const projectId = await newProject();
    await newFinishedPart(projectId, "First day of the year", `${thisYear}-01-01`);
    await newFinishedPart(projectId, "Today", today);
    await newFinishedPart(projectId, "Last year", `${thisYear - 1}-12-31`);
    await newFinishedPart(projectId, "No date", null);
    await newPart(projectId, "Not finished");

    expect(await getHeroStats("user-1")).toMatchObject({
      partsFinished: 4,
      partsFinishedThisYear: 2,
    });
  });

  it("drops a part whose finish is undone", async () => {
    const projectId = await newProject();
    const partId = await newFinishedPart(projectId, "January", today);

    assertSuccess(await undoFinishPart(projectId, partId));

    expect(await getHeroStats("user-1")).toMatchObject({
      partsFinished: 0,
      partsFinishedThisYear: 0,
    });
  });

  it("leaves the completed projects as they were", async () => {
    await newProject({ status: "FINISHED" });
    const projectId = await newProject();
    await newFinishedPart(projectId, "January", today);
    await newFinishedPart(projectId, "February", null);

    expect(await getHeroStats("user-1")).toMatchObject({ projectsCompleted: 1, partsFinished: 2 });
  });

  it("counts nobody else's", async () => {
    const projectId = await newProject({ startingStitches: 500 });
    await newFinishedPart(projectId, "January", today);

    expect(await getHeroStats("user-2")).toMatchObject({
      partsFinished: 0,
      partsFinishedThisYear: 0,
      untrackedStitches: 0,
    });
  });
});

describe("untracked stitches", () => {
  it("are what the dashboards count beyond the sessions, across every project", async () => {
    const before = await newProject({ startingStitches: 2200 });
    assertSuccess(
      await createSession({ projectId: before, date: "2026-03-10", stitchCount: 42_300 }),
    );
    const inParts = await newProject();
    const january = await newPart(inParts, "January");
    assertSuccess(
      await createSession({
        projectId: inParts,
        date: "2026-03-11",
        stitchCount: 200,
        parts: [{ partId: january, stitches: 200 }],
      }),
    );
    assertSuccess(await finishPart(inParts, january, { finishDate: "2026-03-31" }));

    expect(await getHeroStats("user-1")).toMatchObject({
      totalLifetimeStitches: 42_500,
      untrackedStitches: 3000,
    });
    const main = await getMainDashboardData();
    const projects = await getProjectDashboardData();
    expect(main.collectionStats.totalStitchesCompleted).toBe(45_500);
    expect(projects.heroStats.totalStitchesAllProjects).toBe(45_500);
  });

  it("are none when every stitch is in a session", async () => {
    const projectId = await newProject();
    assertSuccess(await createSession({ projectId, date: "2026-03-10", stitchCount: 500 }));

    expect((await getHeroStats("user-1")).untrackedStitches).toBe(0);
  });

  it("leave the averages and the figures tied to days alone", async () => {
    const projectId = await newProject();
    assertSuccess(await createSession({ projectId, date: today, stitchCount: 500 }));
    const paceBefore = await getPaceMetrics("user-1");
    const heroBefore = await getHeroStats("user-1");

    await newFinishedPart(projectId, "January", `${thisYear - 1}-12-31`);

    expect(await getPaceMetrics("user-1")).toEqual(paceBefore);
    expect(await getHeroStats("user-1")).toEqual({
      ...heroBefore,
      partsFinished: 1,
      untrackedStitches: 1000,
    });
  });
});
