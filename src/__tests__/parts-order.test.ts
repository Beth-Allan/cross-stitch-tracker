import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startStatsDatabase, type StatsDatabase } from "@/__tests__/stats-database";
import { assertFailure, assertSuccess } from "@/__tests__/mocks";

/**
 * The order a project's parts are in, written by the real actions and read back as the project's
 * page reads it. A mocked client would only hand back the order the test wrote.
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
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));

const { addPart, addParts, movePart, removePart } = await import("@/lib/actions/part-actions");
const { getChart } = await import("@/lib/actions/chart-actions");

beforeAll(async () => {
  database = await startStatsDatabase();
}, 60_000);

beforeEach(() => database.reset());

afterAll(() => database?.close());

async function projectWith(names: string[]) {
  const chart = await database.prisma.chart.create({
    data: { name: "Sampler", project: { create: { userId: "user-1" } } },
    include: { project: true },
  });
  const projectId = chart.project!.id;
  assertSuccess(await addParts(projectId, { names }));

  const parts = async () => (await getChart(chart.id))!.project!.parts;
  const ids = Object.fromEntries((await parts()).map((part) => [part.name, part.id]));
  return { projectId, ids, order: async () => (await parts()).map((part) => part.name) };
}

const move = (projectId: string, partId: string, afterPartId: string | null) =>
  movePart(projectId, partId, { afterPartId });

describe("the parts' order", () => {
  it.each([
    { what: "back up the list", part: "D", after: "A", order: ["A", "D", "B", "C"] },
    { what: "down the list", part: "A", after: "C", order: ["B", "C", "A", "D"] },
    { what: "to the end", part: "B", after: "D", order: ["A", "C", "D", "B"] },
    { what: "to the front", part: "C", after: null, order: ["C", "A", "B", "D"] },
    { what: "nowhere new", part: "B", after: "A", order: ["A", "B", "C", "D"] },
  ])("moves a part $what", async ({ part, after, order: expected }) => {
    const { projectId, ids, order } = await projectWith(["A", "B", "C", "D"]);

    assertSuccess(await move(projectId, ids[part], after && ids[after]));
    expect(await order()).toEqual(expected);
  });

  it("holds through one move after another, and a new part still goes last", async () => {
    const { projectId, ids, order } = await projectWith(["A", "B", "C"]);

    await move(projectId, ids.C, null);
    await move(projectId, ids.B, null);
    await move(projectId, ids.A, ids.B);
    await addPart(projectId, {
      name: "D",
      stitchCount: null,
      stitchesWide: null,
      stitchesHigh: null,
    });

    expect(await order()).toEqual(["B", "A", "C", "D"]);
  });

  it("keeps a part another tab added, and closes over one it removed", async () => {
    const { projectId, ids, order } = await projectWith(["A", "B", "C"]);
    await addParts(projectId, { names: ["Added since"] });
    await removePart(projectId, ids.B);

    assertSuccess(await move(projectId, ids.A, ids.C));
    expect(await order()).toEqual(["C", "A", "Added since"]);
  });

  // Two adds at one moment could save this before a write held the project's order
  it("goes straight after the part picked when others share its number", async () => {
    const { projectId, ids, order } = await projectWith(["A", "B", "C", "D"]);
    await database.prisma.projectPart.updateMany({ where: { projectId }, data: { sortOrder: 0 } });
    const [first, second, third, last] = await order();

    assertSuccess(await move(projectId, ids[last], ids[first]));
    expect(await order()).toEqual([first, last, second, third]);
  });

  it("changes nothing when the part to go after is gone", async () => {
    const { projectId, ids, order } = await projectWith(["A", "B", "C"]);
    await removePart(projectId, ids.B);

    const result = await move(projectId, ids.C, ids.B);

    assertFailure(result);
    expect(result.error).toBe("That place is gone. Reload the page and pick again.");
    expect(await order()).toEqual(["A", "C"]);
  });

  it("refuses to go after another project's part, and leaves both as they were", async () => {
    const mine = await projectWith(["A", "B"]);
    const other = await projectWith(["X", "Y"]);

    assertFailure(await move(mine.projectId, mine.ids.A, other.ids.Y));
    expect(await mine.order()).toEqual(["A", "B"]);
    expect(await other.order()).toEqual(["X", "Y"]);
  });
});
