import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startStatsDatabase, type StatsDatabase } from "@/__tests__/stats-database";
import { assertFailure, assertSuccess } from "@/__tests__/mocks";
import { partPercent } from "@/components/features/charts/project-detail/part-size";

/**
 * Finishing a part, on the real database: the project's progress is worked out from rows several
 * actions write, so a mocked client could not show that each of them keeps it right.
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

const {
  createSession,
  deleteSession,
  getActiveProjectsForPicker,
  getAllSessions,
  getProjectSessionStats,
  giveSessionsToPart,
  updateSession,
} = await import("@/lib/actions/session-actions");
const { finishPart, finishParts, finishProject, removePart, undoFinishPart, updatePart } =
  await import("@/lib/actions/part-actions");
const { getChart } = await import("@/lib/actions/chart-actions");
const { getMainDashboardData } = await import("@/lib/actions/dashboard-actions");
const { getProjectDashboardData } = await import("@/lib/actions/project-dashboard-actions");
const { getHeroStats, getPersonalBests } = await import("@/lib/queries/stats");

const { getTodayCalendarDate } = await import("@/lib/queries/stats/timezone");

beforeAll(async () => {
  database = await startStatsDatabase();
}, 60_000);

beforeEach(() => database.reset());

afterAll(() => database?.close(), 60_000);

/** A project whose parts are 1,000 stitches each unless the test says otherwise. */
async function projectWith(
  partCount: number,
  {
    startingStitches = 0,
    stitchCount = 1000 as number | null,
    partsExpected = null as number | null,
  } = {},
) {
  const chart = await database.prisma.chart.create({
    data: {
      name: "Twelve Months",
      stitchCount: 12_000,
      project: {
        create: {
          userId: "user-1",
          status: "IN_PROGRESS",
          startingStitches,
          stitchesCompleted: startingStitches,
          partsExpected,
          parts: {
            create: Array.from({ length: partCount }, (_, sortOrder) => ({
              name: `Part ${sortOrder + 1}`,
              sortOrder,
              stitchCount,
            })),
          },
        },
      },
    },
    include: { project: { include: { parts: { orderBy: { sortOrder: "asc" } } } } },
  });
  return {
    chartId: chart.id,
    projectId: chart.project!.id,
    partIds: chart.project!.parts.map((part) => part.id),
  };
}

async function log(projectId: string, date: string, stitchCount: number, partId?: string) {
  const result = await createSession({
    projectId,
    date,
    stitchCount,
    parts: partId ? [{ partId, stitches: stitchCount }] : [],
  });
  assertSuccess(result);
  return result;
}

async function finish(projectId: string, partId: string, finishDate: string | null) {
  assertSuccess(await finishPart(projectId, partId, { finishDate }));
}

async function progressOf(projectId: string) {
  const project = await database.prisma.project.findUniqueOrThrow({ where: { id: projectId } });
  return project.stitchesCompleted;
}

const resize = (stitchCount: number | null) => ({
  name: "Part 1",
  stitchCount,
  stitchesWide: null,
  stitchesHigh: null,
});

describe("finishing a part tops the project up", () => {
  it("by what its sessions fell short, and later stitches for no part still add", async () => {
    const { projectId, partIds } = await projectWith(3);
    await log(projectId, "2026-03-10", 850, partIds[0]);
    expect(await progressOf(projectId)).toBe(850);

    await finish(projectId, partIds[0], "2026-03-31");
    expect(await progressOf(projectId)).toBe(1000);

    await log(projectId, "2026-04-05", 150);
    expect(await progressOf(projectId)).toBe(1150);
  });

  it("never counts 5,000 twice, however it is given out", async () => {
    const { projectId, partIds } = await projectWith(5);
    const { session } = await log(projectId, "2026-03-10", 5000);

    for (const partId of partIds) await finish(projectId, partId, "2026-03-31");
    expect(await progressOf(projectId)).toBe(5000);

    assertSuccess(
      await giveSessionsToPart(projectId, { partId: partIds[0], sessionIds: [session.id] }),
    );
    expect(await progressOf(projectId)).toBe(5000);
  });

  it("works the top-up out again when a later session is given to the part", async () => {
    const { chartId, projectId, partIds } = await projectWith(1);
    await log(projectId, "2026-03-10", 850, partIds[0]);
    await finish(projectId, partIds[0], "2026-03-31");
    expect(await progressOf(projectId)).toBe(1000);
    const { session } = await log(projectId, "2026-04-05", 150);
    expect(await progressOf(projectId)).toBe(1150);

    assertSuccess(
      await giveSessionsToPart(projectId, { partId: partIds[0], sessionIds: [session.id] }),
    );

    expect(await progressOf(projectId)).toBe(1000);
    const chart = await getChart(chartId);
    expect(chart?.project?.parts[0]).toMatchObject({ stitched: 1000, untracked: 0 });
  });

  it("gives 12,000 for twelve finished with nothing logged", async () => {
    const { projectId, partIds } = await projectWith(12);
    for (const partId of partIds) await finish(projectId, partId, null);
    expect(await progressOf(projectId)).toBe(12_000);
  });

  it("does not take another part's later extra for the finished one's", async () => {
    const { projectId, partIds } = await projectWith(2);
    await finish(projectId, partIds[0], "2026-01-31");
    await log(projectId, "2026-03-05", 1500, partIds[1]);
    expect(await progressOf(projectId)).toBe(2500);
  });

  it("only by what starting stitches leave uncovered, on the project, both dashboards and Stats", async () => {
    const { projectId, partIds } = await projectWith(3, { startingStitches: 2500 });
    for (const partId of partIds) await finish(projectId, partId, "2026-03-31");
    await log(projectId, "2026-04-01", 300);

    // Three parts are 3,000, of which 2,500 were there at the start; the 300 came after them
    expect(await progressOf(projectId)).toBe(3300);
    const main = await getMainDashboardData();
    expect(main.collectionStats.totalStitchesCompleted).toBe(3300);
    const projects = await getProjectDashboardData();
    expect(projects.heroStats.totalStitchesAllProjects).toBe(3300);
    expect(await getHeroStats("user-1")).toMatchObject({
      totalLifetimeStitches: 300,
      untrackedStitches: 3000,
    });
  });
});

describe("a SAL's frame, sized only by the whole design's width × height", () => {
  /** 200 × 300, nine parts expected: the frame, then eight parts of 5,000. */
  async function salWithFrame() {
    const { chartId, projectId, partIds } = await projectWith(9, {
      stitchCount: 5000,
      partsExpected: 9,
    });
    const frameSize = { stitchCount: null, stitchesWide: 200, stitchesHigh: 300 };
    await database.prisma.chart.update({
      where: { id: chartId },
      data: { ...frameSize, stitchCount: 0 },
    });
    await database.prisma.projectPart.update({ where: { id: partIds[0] }, data: frameSize });
    return { chartId, projectId, frame: partIds[0], partTwo: partIds[1] };
  }

  const pickedProject = async () => {
    const picker = await getActiveProjectsForPicker();
    assertSuccess(picker);
    return picker.projects[0];
  };
  const untrackedOnStats = async () => (await getHeroStats("user-1")).untrackedStitches;

  it("adds only what was logged to it, until it has a count of its own", async () => {
    const { chartId, projectId, frame, partTwo } = await salWithFrame();
    await log(projectId, "2026-03-10", 9000, frame);
    await finish(projectId, frame, "2026-03-31");

    expect(await pickedProject()).toMatchObject({ stitchesCompleted: 9000, totalStitches: 60_000 });
    const framePart = async () => (await getChart(chartId))!.project!.parts[0];
    expect(await framePart()).toMatchObject({ stitched: 9000, untracked: 0 });
    expect(partPercent(await framePart())).toBe(100);
    expect(await untrackedOnStats()).toBe(0);

    expect((await log(projectId, "2026-04-02", 5000, partTwo)).warning).toBeUndefined();
    expect(await progressOf(projectId)).toBe(14_000);

    const counted = { stitchCount: 10_000, stitchesWide: 200, stitchesHigh: 300 };
    assertSuccess(await updatePart(projectId, frame, { name: "Frame", ...counted }));

    expect(await pickedProject()).toMatchObject({
      stitchesCompleted: 15_000,
      totalStitches: 50_000,
    });
    expect(await framePart()).toMatchObject({ stitched: 9000, untracked: 1000 });
    expect(await untrackedOnStats()).toBe(1000);
  });

  it("covers no other part's shortfall with what goes past a width × height", async () => {
    const { projectId, partIds } = await projectWith(2);
    await database.prisma.projectPart.update({
      where: { id: partIds[0] },
      data: { stitchCount: null, stitchesWide: 50, stitchesHigh: 60 },
    });
    await log(projectId, "2026-03-10", 3500, partIds[0]);
    await finish(projectId, partIds[1], "2026-03-31");

    expect(await progressOf(projectId)).toBe(4500);
    expect(await untrackedOnStats()).toBe(1000);
  });
});

describe("progress follows every write that moves a top-up", () => {
  it("a changed size, and a size given at last", async () => {
    const { projectId, partIds } = await projectWith(1, { stitchCount: null });
    await log(projectId, "2026-03-10", 850, partIds[0]);
    await finish(projectId, partIds[0], "2026-03-31");
    expect(await progressOf(projectId)).toBe(850);

    assertSuccess(await updatePart(projectId, partIds[0], resize(1000)));
    expect(await progressOf(projectId)).toBe(1000);

    assertSuccess(await updatePart(projectId, partIds[0], resize(1120)));
    expect(await progressOf(projectId)).toBe(1120);
  });

  it("an undone finish, which also drops the date", async () => {
    const { projectId, partIds } = await projectWith(1);
    await log(projectId, "2026-03-10", 850, partIds[0]);
    await finish(projectId, partIds[0], "2026-03-31");

    assertSuccess(await undoFinishPart(projectId, partIds[0]));

    expect(await progressOf(projectId)).toBe(850);
    const part = await database.prisma.projectPart.findUniqueOrThrow({
      where: { id: partIds[0] },
    });
    expect(part).toMatchObject({ finishedAt: null, finishDate: null });
  });

  it("a changed finish date, which keeps the moment it was marked", async () => {
    const { projectId, partIds } = await projectWith(1);
    await log(projectId, "2026-03-10", 300);
    await finish(projectId, partIds[0], "2026-03-01");
    expect(await progressOf(projectId)).toBe(1300);
    const before = await database.prisma.projectPart.findUniqueOrThrow({
      where: { id: partIds[0] },
    });

    assertSuccess(
      await finishPart(projectId, partIds[0], { finishDate: "2026-03-31", changesDate: true }),
    );

    expect(await progressOf(projectId)).toBe(1000);
    const after = await database.prisma.projectPart.findUniqueOrThrow({
      where: { id: partIds[0] },
    });
    expect(after.finishedAt).toEqual(before.finishedAt);
    expect(after.finishDate).toEqual(new Date("2026-03-31T00:00:00Z"));
  });

  it("a removed part, whose sessions can then cover another's top-up", async () => {
    const { projectId, partIds } = await projectWith(2);
    await log(projectId, "2026-03-10", 600, partIds[0]);
    await finish(projectId, partIds[0], "2026-03-31");
    await finish(projectId, partIds[1], "2026-03-31");
    expect(await progressOf(projectId)).toBe(2000);

    assertSuccess(await removePart(projectId, partIds[0]));
    expect(await progressOf(projectId)).toBe(1000);
  });

  it("a removed part that shared a session with the finished one", async () => {
    const { projectId, partIds } = await projectWith(2);
    assertSuccess(
      await createSession({
        projectId,
        date: "2026-03-10",
        stitchCount: 230,
        parts: [
          { partId: partIds[0], stitches: 150 },
          { partId: partIds[1], stitches: 80 },
        ],
      }),
    );
    await finish(projectId, partIds[0], "2026-03-31");
    expect(await progressOf(projectId)).toBe(1080);

    // Its 80 are now for no part, so they may be the finished part's
    assertSuccess(await removePart(projectId, partIds[1]));
    expect(await progressOf(projectId)).toBe(1000);
  });

  it("a session for no part, its date moved to before the finish", async () => {
    const { projectId, partIds } = await projectWith(1);
    await finish(projectId, partIds[0], "2026-03-31");
    const { session } = await log(projectId, "2026-04-01", 300);
    expect(await progressOf(projectId)).toBe(1300);

    assertSuccess(
      await updateSession(session.id, {
        projectId,
        date: "2026-03-30",
        stitchCount: 300,
        parts: [],
      }),
    );
    expect(await progressOf(projectId)).toBe(1000);
  });

  it("an edited and a deleted session", async () => {
    const { projectId, partIds } = await projectWith(1);
    const { session } = await log(projectId, "2026-03-10", 850, partIds[0]);
    await finish(projectId, partIds[0], "2026-03-31");

    assertSuccess(
      await updateSession(session.id, {
        projectId,
        date: "2026-03-10",
        stitchCount: 1200,
        parts: [{ partId: partIds[0], stitches: 1200 }],
      }),
    );
    expect(await progressOf(projectId)).toBe(1200);

    assertSuccess(await deleteSession(session.id));
    expect(await progressOf(projectId)).toBe(1000);
  });
});

describe("what a finish does not touch", () => {
  it("leaves the project's status, and the figures tied to days, as they were", async () => {
    const { projectId, partIds } = await projectWith(2);
    await log(projectId, getTodayCalendarDate("America/Edmonton"), 850, partIds[0]);
    const statsBefore = await getProjectSessionStats(projectId);
    const bestsBefore = await getPersonalBests("user-1", "all");
    const heroBefore = await getHeroStats("user-1");
    expect(heroBefore).toMatchObject({ stitchesThisMonth: 850, stitchesThisYear: 850 });

    await finish(projectId, partIds[0], getTodayCalendarDate("America/Edmonton"));
    await finish(projectId, partIds[1], null);
    expect(await progressOf(projectId)).toBe(2000);

    expect(await getProjectSessionStats(projectId)).toEqual(statsBefore);
    expect(await getPersonalBests("user-1", "all")).toEqual(bestsBefore);
    expect(await getHeroStats("user-1")).toEqual({
      ...heroBefore,
      partsFinished: 2,
      partsFinishedThisYear: 1,
      untrackedStitches: 1150,
    });
    const project = await database.prisma.project.findUniqueOrThrow({ where: { id: projectId } });
    expect(project).toMatchObject({ status: "IN_PROGRESS", finishDate: null });
  });

  it("does raise Total Stitches on both dashboards", async () => {
    const { projectId, partIds } = await projectWith(2);
    await log(projectId, "2026-03-10", 850, partIds[0]);
    await finish(projectId, partIds[0], "2026-03-31");

    const main = await getMainDashboardData();
    const projects = await getProjectDashboardData();
    expect(main.collectionStats.totalStitchesCompleted).toBe(1000);
    expect(projects.heroStats.totalStitchesAllProjects).toBe(1000);
  });
});

describe("what the screens are told", () => {
  it("gives each part its finish date and its untracked stitches, on every list", async () => {
    const { chartId, projectId, partIds } = await projectWith(3);
    await log(projectId, "2026-03-10", 850, partIds[0]);
    await finish(projectId, partIds[0], "2026-03-31");

    const chart = await getChart(chartId);
    expect(chart?.project?.parts).toEqual([
      expect.objectContaining({
        stitched: 850,
        untracked: 150,
        finishDate: new Date("2026-03-31T00:00:00Z"),
      }),
      expect.objectContaining({ stitched: 0, untracked: 0, finishDate: null }),
      expect.objectContaining({ stitched: 0, untracked: 0, finishDate: null }),
    ]);

    const picker = await getActiveProjectsForPicker();
    assertSuccess(picker);
    expect(picker.projects[0].parts.find(({ id }) => id === partIds[0])?.untracked).toBe(150);
    const all = await getAllSessions({ page: 1, sort: "date", dir: "desc" });
    assertSuccess(all);
    expect(all.sessions[0].projectParts?.find(({ id }) => id === partIds[0])?.untracked).toBe(150);
  });

  it("names no untracked stitches where stitches for no part cover the shortfall", async () => {
    const { chartId, projectId, partIds } = await projectWith(1);
    await log(projectId, "2026-03-10", 850, partIds[0]);
    await log(projectId, "2026-03-11", 150);
    await finish(projectId, partIds[0], "2026-03-31");

    const chart = await getChart(chartId);
    expect(chart?.project?.parts[0]).toMatchObject({ stitched: 850, untracked: 0 });
  });

  it("does not warn of going past 100% when a session only fills a top-up in", async () => {
    const { projectId, partIds } = await projectWith(1);
    await database.prisma.chart.updateMany({ data: { stitchCount: 1000 } });
    await finish(projectId, partIds[0], "2026-03-31");

    expect((await log(projectId, "2026-04-02", 1000, partIds[0])).warning).toBeUndefined();
    expect((await log(projectId, "2026-04-03", 10, partIds[0])).warning).toBe("overTotal");
  });
});

describe("finishPart", () => {
  it("refuses a date no place on Earth has reached, and writes nothing", async () => {
    const { projectId, partIds } = await projectWith(1);

    const result = await finishPart(projectId, partIds[0], { finishDate: "2999-01-01" });

    assertFailure(result);
    expect(result.error).toBe("Finish date cannot be in the future");
    expect(await progressOf(projectId)).toBe(0);
  });

  const finishOf = (id: string) =>
    database.prisma.projectPart.findUniqueOrThrow({
      where: { id },
      select: { finishedAt: true, finishDate: true },
    });

  it.each([
    ["no date", null],
    ["another date", "2026-04-02"],
  ])(
    "keeps the date another tab gave it when a stale Mark finished arrives with %s",
    async (_, finishDate) => {
      const { projectId, partIds } = await projectWith(1);
      await finish(projectId, partIds[0], "2026-03-28");
      const before = await finishOf(partIds[0]);

      const result = await finishPart(projectId, partIds[0], { finishDate });

      assertFailure(result);
      expect(result.error).toBe("The parts have changed. Reload the page and pick again.");
      expect(before.finishDate).toEqual(new Date("2026-03-28T00:00:00Z"));
      expect(await finishOf(partIds[0])).toEqual(before);
    },
  );

  it.each([
    ["to another day", "2026-03-30", new Date("2026-03-30T00:00:00Z")],
    ["to no day", null, null],
  ])("changes the date %s, and not when she marked it", async (_, finishDate, saved) => {
    const { projectId, partIds } = await projectWith(1);
    await finish(projectId, partIds[0], "2026-03-28");
    const { finishedAt } = await finishOf(partIds[0]);

    assertSuccess(await finishPart(projectId, partIds[0], { finishDate, changesDate: true }));

    expect(await finishOf(partIds[0])).toEqual({ finishedAt, finishDate: saved });
  });

  it("does not finish a part again from a stale Change date, once another tab undid it", async () => {
    const { projectId, partIds } = await projectWith(1);
    await finish(projectId, partIds[0], "2026-03-28");
    assertSuccess(await undoFinishPart(projectId, partIds[0]));

    const result = await finishPart(projectId, partIds[0], {
      finishDate: "2026-03-30",
      changesDate: true,
    });

    assertFailure(result);
    expect(await finishOf(partIds[0])).toEqual({ finishedAt: null, finishDate: null });
    expect(await progressOf(projectId)).toBe(0);
  });
});

describe("an Edit left open while another tab saves", () => {
  it("leaves the size set there alone when only the name was changed here", async () => {
    const { projectId, partIds } = await projectWith(1, { stitchCount: null });
    const sized = { stitchCount: 2700, stitchesWide: 45, stitchesHigh: 60 };
    assertSuccess(await updatePart(projectId, partIds[0], sized));

    assertSuccess(await updatePart(projectId, partIds[0], { name: "March" }));

    expect(
      await database.prisma.projectPart.findUnique({ where: { id: partIds[0] } }),
    ).toMatchObject({ name: "March", ...sized });
  });

  it("saves when neither the name nor the size was changed", async () => {
    const { projectId, partIds } = await projectWith(1);

    assertSuccess(await updatePart(projectId, partIds[0], {}));

    expect(
      await database.prisma.projectPart.findUnique({ where: { id: partIds[0] } }),
    ).toMatchObject({ name: "Part 1", stitchCount: 1000 });
  });
});

describe("finishing several parts in one step", () => {
  const finishedOf = async (projectId: string) =>
    (
      await database.prisma.projectPart.findMany({
        where: { projectId, finishedAt: { not: null } },
        orderBy: { sortOrder: "asc" },
      })
    ).map(({ id, finishDate }) => ({ id, finishDate }));

  it.each([
    ["one date for all of them", "2026-03-31", new Date("2026-03-31T00:00:00Z")],
    ["no date", null, null],
  ])("marks five of twelve, with %s", async (_, finishDate, saved) => {
    const { projectId, partIds } = await projectWith(12);
    const five = partIds.slice(0, 5);

    assertSuccess(await finishParts(projectId, { partIds: five, finishDate }));

    expect(await finishedOf(projectId)).toEqual(five.map((id) => ({ id, finishDate: saved })));
    expect(await progressOf(projectId)).toBe(5000);
  });

  it("gives the progress that finishing them one by one gives", async () => {
    // 850 logged to part 1, 400 to no part before the day and 300 after it, 1,300 to part 3:
    // parts 1 to 3 fall short by 1,150, of which the 400 and part 3's extra 300 cover 700
    async function logged() {
      const project = await projectWith(4);
      await log(project.projectId, "2026-03-10", 850, project.partIds[0]);
      await log(project.projectId, "2026-03-11", 400);
      await log(project.projectId, "2026-03-12", 1300, project.partIds[2]);
      await log(project.projectId, "2026-04-05", 300);
      return project;
    }
    const together = await logged();
    const oneByOne = await logged();

    assertSuccess(
      await finishParts(together.projectId, {
        partIds: together.partIds.slice(0, 3),
        finishDate: "2026-03-31",
      }),
    );
    for (const partId of oneByOne.partIds.slice(0, 3)) {
      await finish(oneByOne.projectId, partId, "2026-03-31");
    }

    expect(await progressOf(together.projectId)).toBe(3300);
    expect(await progressOf(oneByOne.projectId)).toBe(3300);
  });

  it("changes none of them when one is gone, or was finished in another tab", async () => {
    const { projectId, partIds } = await projectWith(4);
    assertSuccess(await removePart(projectId, partIds[0]));
    await finish(projectId, partIds[1], "2026-02-28");

    for (const stale of [partIds[0], partIds[1]]) {
      const result = await finishParts(projectId, {
        partIds: [stale, partIds[2], partIds[3]],
        finishDate: "2026-03-31",
      });
      assertFailure(result);
      expect(result.error).toBe("The parts have changed. Reload the page and pick again.");
    }

    expect(await finishedOf(projectId)).toEqual([
      { id: partIds[1], finishDate: new Date("2026-02-28T00:00:00Z") },
    ]);
    expect(await progressOf(projectId)).toBe(1000);
  });

  it("never touches another project's part", async () => {
    const { projectId, partIds } = await projectWith(1);
    const other = await projectWith(1);

    assertFailure(
      await finishParts(projectId, { partIds: [partIds[0], other.partIds[0]], finishDate: null }),
    );
    expect(await finishedOf(projectId)).toEqual([]);
    expect(await finishedOf(other.projectId)).toEqual([]);
  });
});

describe("the offer to finish the project", () => {
  async function offerAfter(projectId: string, partId: string, finishDate: string | null = null) {
    const result = await finishPart(projectId, partId, { finishDate });
    assertSuccess(result);
    return result.projectOffer;
  }

  it("comes with the last part, filled in with the latest of the parts' dates", async () => {
    const { projectId, partIds } = await projectWith(3);

    expect(await offerAfter(projectId, partIds[0], "2026-03-31")).toBeNull();
    expect(await offerAfter(projectId, partIds[1], "2026-01-31")).toBeNull();
    expect(await offerAfter(projectId, partIds[2])).toEqual({ finishDate: "2026-03-31" });
  });

  it("comes when several finished together are the last", async () => {
    const { projectId, partIds } = await projectWith(3);
    await finish(projectId, partIds[0], null);

    const some = await finishParts(projectId, { partIds: [partIds[1]], finishDate: null });
    assertSuccess(some);
    expect(some.projectOffer).toBeNull();
    const rest = await finishParts(projectId, { partIds: [partIds[2]], finishDate: null });
    assertSuccess(rest);
    expect(rest.projectOffer).toEqual({ finishDate: null });
  });

  it("keeps the date the project already has when no part gives one", async () => {
    const { projectId, partIds } = await projectWith(1);
    await database.prisma.project.update({
      where: { id: projectId },
      data: { finishDate: new Date("2026-02-14T00:00:00Z") },
    });
    expect(await offerAfter(projectId, partIds[0])).toEqual({ finishDate: "2026-02-14" });
  });

  it("waits for the parts still expected", async () => {
    const { projectId, partIds } = await projectWith(2, { partsExpected: 3 });
    const result = await finishParts(projectId, { partIds, finishDate: "2026-03-31" });
    assertSuccess(result);
    expect(result.projectOffer).toBeNull();
  });

  it("does not come from a changed date", async () => {
    const { projectId, partIds } = await projectWith(1);
    expect(await offerAfter(projectId, partIds[0])).not.toBeNull();
    const changed = await finishPart(projectId, partIds[0], {
      finishDate: "2026-03-31",
      changesDate: true,
    });
    assertSuccess(changed);
    expect(changed.projectOffer).toBeNull();
  });

  it.each(["FINISHED", "FFO"] as const)("does not come on a project already %s", async (status) => {
    const { projectId, partIds } = await projectWith(1);
    await database.prisma.project.update({ where: { id: projectId }, data: { status } });
    expect(await offerAfter(projectId, partIds[0])).toBeNull();
  });

  it("changes the project only once she says yes", async () => {
    const { projectId, partIds } = await projectWith(1);
    await offerAfter(projectId, partIds[0], "2026-03-31");
    const project = () => database.prisma.project.findUniqueOrThrow({ where: { id: projectId } });
    expect(await project()).toMatchObject({ status: "IN_PROGRESS", finishDate: null });

    assertSuccess(await finishProject(projectId, { finishDate: "2026-04-02" }));

    expect(await project()).toMatchObject({
      status: "FINISHED",
      finishDate: new Date("2026-04-02T00:00:00Z"),
      stitchesCompleted: 1000,
    });
  });

  it.each([
    ["the project was finished or framed since", { status: "FFO" as const }],
    ["another part is expected since", { partsExpected: 2 }],
  ])("is refused once %s, and changes nothing", async (_, since) => {
    const { projectId, partIds } = await projectWith(1);
    expect(await offerAfter(projectId, partIds[0])).not.toBeNull();
    const finishDate = new Date("2026-04-10T00:00:00Z");
    await database.prisma.project.update({
      where: { id: projectId },
      data: { ...since, finishDate },
    });

    const result = await finishProject(projectId, { finishDate: "2026-04-02" });

    assertFailure(result);
    expect(result.error).toBe("This project has changed. Reload the page and look again.");
    const project = await database.prisma.project.findUniqueOrThrow({ where: { id: projectId } });
    expect(project).toMatchObject({ status: "IN_PROGRESS", ...since, finishDate });
  });
});
