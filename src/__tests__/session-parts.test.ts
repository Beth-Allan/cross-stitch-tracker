import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startStatsDatabase, type StatsDatabase } from "@/__tests__/stats-database";
import { assertFailure, assertSuccess } from "@/__tests__/mocks";
import type { SessionFormInput } from "@/lib/validations/session";

/**
 * A session shared between parts, saved and read by the real queries. Which rows an edit keeps,
 * replaces or clears happens in the database, so a mocked client could not show it.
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
  getSessionsForProject,
  giveSessionsToPart,
  updateSession,
} = await import("@/lib/actions/session-actions");
const { getChart } = await import("@/lib/actions/chart-actions");
const { getPersonalBests } = await import("@/lib/queries/stats");
const { loadPartStitches } = await import("@/lib/queries/part-stitches");
const { lastStitchedPart } = await import("@/lib/utils/logging-parts");

beforeAll(async () => {
  database = await startStatsDatabase();
}, 60_000);

beforeEach(() => database.reset());

afterAll(() => database?.close(), 60_000);

async function projectWith(
  partNames: string[],
  { startingStitches = 0, status = "IN_PROGRESS" as "IN_PROGRESS" | "FINISHED" } = {},
) {
  const chart = await database.prisma.chart.create({
    data: {
      name: "Twelve Months",
      stitchCount: 32_400,
      project: {
        create: {
          userId: "user-1",
          status,
          startingStitches,
          stitchesCompleted: startingStitches,
          parts: { create: partNames.map((name, sortOrder) => ({ name, sortOrder })) },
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

function session(projectId: string, input: Partial<SessionFormInput>): SessionFormInput {
  return { projectId, date: "2026-04-10", stitchCount: 230, ...input };
}

async function logged(projectId: string, input: Partial<SessionFormInput>) {
  const result = await createSession(session(projectId, input));
  assertSuccess(result);
  return result.session.id;
}

/** What each part was given in a session, by part name. */
async function splitOf(sessionId: string) {
  const rows = await database.prisma.stitchSessionPart.findMany({
    where: { sessionId },
    select: { stitches: true, part: { select: { name: true } } },
  });
  return Object.fromEntries(rows.map(({ part, stitches }) => [part.name, stitches]));
}

async function progressOf(projectId: string) {
  const project = await database.prisma.project.findUniqueOrThrow({ where: { id: projectId } });
  return project.stitchesCompleted;
}

describe("logging a session to parts", () => {
  it("gives it all to one part", async () => {
    const { projectId, partIds } = await projectWith(["March", "April"]);

    const id = await logged(projectId, {
      stitchCount: 150,
      parts: [{ partId: partIds[0], stitches: 150 }],
    });

    expect(await splitOf(id)).toEqual({ March: 150 });
    expect(await progressOf(projectId)).toBe(150);
  });

  it("logs 150 on March and 80 on April as one session of 230", async () => {
    const { projectId, partIds } = await projectWith(["March", "April"], {
      startingStitches: 1000,
    });

    const id = await logged(projectId, {
      stitchCount: 230,
      parts: [
        { partId: partIds[0], stitches: 150 },
        { partId: partIds[1], stitches: 80 },
      ],
    });

    expect(await splitOf(id)).toEqual({ March: 150, April: 80 });
    expect(await progressOf(projectId)).toBe(1230);

    const stats = await getProjectSessionStats(projectId);
    assertSuccess(stats);
    expect(stats.stats).toMatchObject({ sessionsLogged: 1, totalStitches: 230 });

    const bests = await getPersonalBests("user-1", "all");
    expect(bests.find(({ type }) => type === "bestSession")?.value).toBe(230);
  });

  it("keeps what is given to no part as the project's alone", async () => {
    const { projectId, partIds } = await projectWith(["March"]);

    const id = await logged(projectId, {
      stitchCount: 230,
      parts: [{ partId: partIds[0], stitches: 150 }],
    });

    expect(await splitOf(id)).toEqual({ March: 150 });
    expect(await progressOf(projectId)).toBe(230);
  });

  it("logs to no part at all", async () => {
    const { projectId } = await projectWith(["March"]);

    const id = await logged(projectId, { stitchCount: 230, parts: [] });

    expect(await splitOf(id)).toEqual({});
    expect(await progressOf(projectId)).toBe(230);
  });

  it("refuses another project's part and saves nothing", async () => {
    const { projectId } = await projectWith(["March"]);
    const other = await projectWith(["Sugar Skull"]);

    const result = await createSession(
      session(projectId, { parts: [{ partId: other.partIds[0], stitches: 150 }] }),
    );

    assertFailure(result);
    expect(result.error).toBe(
      "One of those parts is no longer on this project. Reload the page and try again.",
    );
    expect(await database.prisma.stitchSession.count()).toBe(0);
  });
});

describe("editing and deleting a shared session", () => {
  async function sharedSession() {
    const project = await projectWith(["March", "April"]);
    const [march, april] = project.partIds;
    const id = await logged(project.projectId, {
      parts: [
        { partId: march, stitches: 150 },
        { partId: april, stitches: 80 },
      ],
    });
    return { ...project, march, april, id };
  }

  it("keeps the split when the edit leaves the list out", async () => {
    const { projectId, id } = await sharedSession();

    assertSuccess(await updateSession(id, session(projectId, { date: "2026-04-09" })));

    expect(await splitOf(id)).toEqual({ March: 150, April: 80 });
    expect(await progressOf(projectId)).toBe(230);
  });

  it("replaces the split when the edit sends one, and progress follows", async () => {
    const { projectId, id, march } = await sharedSession();

    const parts = [{ partId: march, stitches: 90 }];
    assertSuccess(await updateSession(id, session(projectId, { stitchCount: 100, parts })));

    expect(await splitOf(id)).toEqual({ March: 90 });
    expect(await progressOf(projectId)).toBe(100);
  });

  it("clears the split when the edit sends an empty list", async () => {
    const { projectId, id } = await sharedSession();

    assertSuccess(await updateSession(id, session(projectId, { parts: [] })));

    expect(await splitOf(id)).toEqual({});
    expect(await progressOf(projectId)).toBe(230);
  });

  it("refuses a total under the split it would keep, and changes nothing", async () => {
    const { projectId, id } = await sharedSession();

    const result = await updateSession(id, session(projectId, { stitchCount: 200 }));

    assertFailure(result);
    expect(result.error).toBe(
      "This session's parts add up to 230, more than its total. Reload the page and try again.",
    );
    expect(await progressOf(projectId)).toBe(230);
    const saved = await database.prisma.stitchSession.findUniqueOrThrow({ where: { id } });
    expect(saved.stitchCount).toBe(230);
  });

  it("refuses another project's part and keeps the split", async () => {
    const { projectId, id } = await sharedSession();
    const other = await projectWith(["Sugar Skull"]);

    const parts = [{ partId: other.partIds[0], stitches: 10 }];
    assertFailure(await updateSession(id, session(projectId, { parts })));

    expect(await splitOf(id)).toEqual({ March: 150, April: 80 });
  });

  it("takes the split and the stitches with a deleted session", async () => {
    const { projectId, id } = await sharedSession();

    assertSuccess(await deleteSession(id));

    expect(await splitOf(id)).toEqual({});
    expect(await progressOf(projectId)).toBe(0);
  });
});

describe("giving earlier sessions to a part", () => {
  const savedSessions = (projectId: string) =>
    database.prisma.stitchSession.findMany({ where: { projectId }, orderBy: { id: "asc" } });

  it("gives five to March and leaves the project's total and every session as it was", async () => {
    const { projectId, partIds } = await projectWith(["March", "April"], {
      startingStitches: 1000,
    });
    const given = [];
    for (const [index, stitchCount] of [240, 150, 420, 205, 310].entries()) {
      given.push(
        await logged(projectId, {
          date: `2026-03-0${index + 1}`,
          stitchCount,
          timeSpentMinutes: 60 + index,
          parts: [],
        }),
      );
    }
    const left = await logged(projectId, { stitchCount: 90, parts: [] });
    const before = await savedSessions(projectId);

    assertSuccess(await giveSessionsToPart(projectId, { partId: partIds[0], sessionIds: given }));

    expect(await Promise.all(given.map(splitOf))).toEqual([
      { March: 240 },
      { March: 150 },
      { March: 420 },
      { March: 205 },
      { March: 310 },
    ]);
    expect(await splitOf(left)).toEqual({});
    expect(await savedSessions(projectId)).toEqual(before);
    expect(await progressOf(projectId)).toBe(2415);
  });

  it("gives a session shared 150 and 80 to a third part as one row of 230", async () => {
    const { projectId, partIds } = await projectWith(["March", "April", "May"]);
    const [march, april, may] = partIds;
    const id = await logged(projectId, {
      stitchCount: 230,
      parts: [
        { partId: march, stitches: 150 },
        { partId: april, stitches: 80 },
      ],
    });

    assertSuccess(await giveSessionsToPart(projectId, { partId: may, sessionIds: [id] }));

    expect(
      await database.prisma.stitchSessionPart.findMany({
        select: { sessionId: true, partId: true, stitches: true },
      }),
    ).toEqual([{ sessionId: id, partId: may, stitches: 230 }]);
    expect(await progressOf(projectId)).toBe(230);
  });

  it("gives the whole of a session that was partly for the same part", async () => {
    const { projectId, partIds } = await projectWith(["March"]);
    const id = await logged(projectId, { parts: [{ partId: partIds[0], stitches: 150 }] });

    assertSuccess(await giveSessionsToPart(projectId, { partId: partIds[0], sessionIds: [id] }));

    expect(await splitOf(id)).toEqual({ March: 230 });
  });

  it("refuses them all when one is another project's, and changes nothing", async () => {
    const mine = await projectWith(["March", "April"]);
    const other = await projectWith(["Border"]);
    const own = await logged(mine.projectId, {
      parts: [{ partId: mine.partIds[1], stitches: 80 }],
    });
    const theirs = await logged(other.projectId, { parts: [] });

    const result = await giveSessionsToPart(mine.projectId, {
      partId: mine.partIds[0],
      sessionIds: [own, theirs],
    });

    assertFailure(result);
    expect(result.error).toBe(
      "One of those sessions is no longer on this project. Reload the page and try again.",
    );
    expect(await splitOf(own)).toEqual({ April: 80 });
    expect(await splitOf(theirs)).toEqual({});
  });

  it("refuses another project's part and changes nothing", async () => {
    const mine = await projectWith(["March"]);
    const other = await projectWith(["Border"]);
    const own = await logged(mine.projectId, {
      parts: [{ partId: mine.partIds[0], stitches: 80 }],
    });

    const result = await giveSessionsToPart(mine.projectId, {
      partId: other.partIds[0],
      sessionIds: [own],
    });

    assertFailure(result);
    expect(result.error).toBe(
      "One of those parts is no longer on this project. Reload the page and try again.",
    );
    expect(await splitOf(own)).toEqual({ March: 80 });
  });
});

describe("a session of 0 stitches, which no form can save", () => {
  it("is refused by name when given to a part, and none of the others are given", async () => {
    const { projectId, partIds } = await projectWith(["March", "April"]);
    const good = await logged(projectId, { parts: [{ partId: partIds[1], stitches: 80 }] });
    const { id: empty } = await database.prisma.stitchSession.create({
      data: { projectId, date: new Date("2026-04-09T00:00:00Z"), stitchCount: 0 },
    });

    const result = await giveSessionsToPart(projectId, {
      partId: partIds[0],
      sessionIds: [good, empty],
    });

    assertFailure(result);
    expect(result.error).toBe(
      "One of those sessions has 0 stitches, so there is nothing to give. Edit its stitches or leave it out, then try again.",
    );
    expect(await splitOf(good)).toEqual({ April: 80 });
    expect(await splitOf(empty)).toEqual({});
  });
});

describe("what each part has been given so far", () => {
  const figures = (parts: { name: string; stitched: number }[]) =>
    Object.fromEntries(parts.map(({ name, stitched }) => [name, stitched]));

  it("adds up a part's own share of every session, and nothing given to no part", async () => {
    const { chartId, projectId, partIds } = await projectWith(["March", "April", "May"], {
      startingStitches: 1000,
    });
    const [march, april] = partIds;
    await logged(projectId, {
      stitchCount: 250,
      parts: [
        { partId: march, stitches: 150 },
        { partId: april, stitches: 80 },
      ],
    });
    await logged(projectId, { stitchCount: 500, parts: [{ partId: march, stitches: 500 }] });
    await logged(projectId, { stitchCount: 40, parts: [] });

    const chart = await getChart(chartId);

    expect(figures(chart!.project!.parts)).toEqual({ March: 650, April: 80, May: 0 });
  });

  it("tells nobody else what a part was given", async () => {
    const { projectId, partIds } = await projectWith(["March"]);
    await logged(projectId, { stitchCount: 150, parts: [{ partId: partIds[0], stitches: 150 }] });
    const march = [{ id: partIds[0] }];

    expect((await loadPartStitches("user-1", march))(march)[0].stitched).toBe(150);
    expect((await loadPartStitches("user-2", march))(march)[0].stitched).toBe(0);
  });

  it("gives the logging box each part's figure and its size, by either list", async () => {
    const { projectId, partIds } = await projectWith(["March", "April", "May"]);
    const [march, april] = partIds;
    await database.prisma.projectPart.update({
      where: { id: march },
      data: { stitchCount: 2700, stitchesWide: 50, stitchesHigh: 60 },
    });
    await database.prisma.projectPart.update({
      where: { id: april },
      data: { stitchesWide: 45, stitchesHigh: 40 },
    });
    await logged(projectId, { stitchCount: 150, parts: [{ partId: march, stitches: 150 }] });
    const expected = [
      expect.objectContaining({ name: "March", stitched: 150, size: 2700 }),
      expect.objectContaining({ name: "April", stitched: 0, size: 1800 }),
      expect.objectContaining({ name: "May", stitched: 0, size: 0 }),
    ];

    const picker = await getActiveProjectsForPicker();
    assertSuccess(picker);
    expect(picker.projects[0].parts).toEqual(expected);

    const all = await getAllSessions({ page: 1, sort: "date", dir: "desc" });
    assertSuccess(all);
    expect(all.sessions[0].projectParts).toEqual(expected);
  });
});

describe("what the logging box is given", () => {
  const names = (parts: { name: string }[] | undefined) => parts?.map(({ name }) => name);

  it("lists a project's parts with the last one stitched first, by either route", async () => {
    const { chartId, projectId, partIds } = await projectWith(["January", "February", "March"]);
    const [january, , march] = partIds;
    await logged(projectId, { date: "2026-04-01", parts: [{ partId: january, stitches: 230 }] });
    await logged(projectId, { date: "2026-04-08", parts: [{ partId: march, stitches: 10 }] });
    await logged(projectId, { date: "2026-04-10", parts: [] });

    const picker = await getActiveProjectsForPicker();
    assertSuccess(picker);
    expect(names(picker.projects[0].parts)).toEqual(["March", "January", "February"]);

    const chart = await getChart(chartId);
    expect(lastStitchedPart(chart!.project!.parts)?.name).toBe("March");
  });

  it("answers with the part before it once March is finished", async () => {
    const { projectId, partIds } = await projectWith(["January", "February", "March"]);
    const [, february, march] = partIds;
    await logged(projectId, { date: "2026-04-01", parts: [{ partId: february, stitches: 1 }] });
    await logged(projectId, { date: "2026-04-08", parts: [{ partId: march, stitches: 1 }] });
    await database.prisma.projectPart.update({
      where: { id: march },
      data: { finishedAt: new Date() },
    });

    const picker = await getActiveProjectsForPicker();
    assertSuccess(picker);
    expect(names(picker.projects[0].parts)).toEqual(["February", "January", "March"]);
  });

  it("gives every session its split, and the Sessions page a finished project's parts too", async () => {
    const { projectId, partIds } = await projectWith(["March", "April"], { status: "FINISHED" });
    await logged(projectId, { parts: [{ partId: partIds[1], stitches: 80 }] });
    const split = [{ partId: partIds[1], stitches: 80 }];

    const own = await getSessionsForProject(projectId);
    assertSuccess(own);
    expect(own.sessions[0].parts).toEqual(split);

    const all = await getAllSessions({ page: 1, sort: "date", dir: "desc" });
    assertSuccess(all);
    expect(all.sessions[0].parts).toEqual(split);
    expect(names(all.sessions[0].projectParts)).toEqual(["April", "March"]);
  });

  it("lists a shared session's parts in the project's own order, by either list", async () => {
    const { projectId, partIds } = await projectWith(["March", "April"]);
    const [march, april] = partIds;
    await logged(projectId, {
      parts: [
        { partId: april, stitches: 80 },
        { partId: march, stitches: 150 },
      ],
    });
    const inOrder = [
      { partId: march, stitches: 150 },
      { partId: april, stitches: 80 },
    ];

    const own = await getSessionsForProject(projectId);
    assertSuccess(own);
    expect(own.sessions[0].parts).toEqual(inOrder);

    const all = await getAllSessions({ page: 1, sort: "date", dir: "desc" });
    assertSuccess(all);
    expect(all.sessions[0].parts).toEqual(inOrder);
  });
});
