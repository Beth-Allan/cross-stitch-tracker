import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startStatsDatabase, type StatsDatabase } from "@/__tests__/stats-database";
import { assertFailure, assertSuccess } from "@/__tests__/mocks";

/**
 * Which part a chart's files belong to, written by the real actions and read back as the project's
 * page reads it. Nothing in the database ties a file's part to its own chart, so only the actions
 * can refuse a stranger, and a mocked client would agree with whatever they asked it.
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

const { addPart, giveFilesToParts, givePartFiles, removePart, updatePart } =
  await import("@/lib/actions/part-actions");
const { getChart } = await import("@/lib/actions/chart-actions");

const NO_SIZE = { stitchCount: null, stitchesWide: null, stitchesHigh: null };
const GONE = "A file has gone. Reload the page and pick again.";

beforeAll(async () => {
  database = await startStatsDatabase();
}, 60_000);

beforeEach(() => database.reset());

afterAll(() => database?.close());

/** A project with parts and files, each found by its name. */
async function projectWith(names: string[], filenames: string[], userId = "user-1") {
  const { prisma } = database;
  const chart = await prisma.chart.create({
    data: {
      name: "Sampler",
      project: {
        create: {
          userId,
          parts: { create: names.map((name, sortOrder) => ({ name, sortOrder })) },
        },
      },
      files: {
        create: filenames.map((filename) => ({
          url: `files/x/${filename}`,
          filename,
          mimeType: "application/pdf",
          fileSize: 5000,
        })),
      },
    },
    include: { project: { include: { parts: true } }, files: true },
  });
  const project = chart.project!;

  return {
    chartId: chart.id,
    projectId: project.id,
    part: Object.fromEntries(project.parts.map(({ name, id }) => [name, id])),
    file: Object.fromEntries(chart.files.map(({ filename, id }) => [filename, id])),
    /** Every file on the chart, with the name of the part it is given to */
    given: async () => {
      const files = await prisma.chartFile.findMany({
        where: { chartId: chart.id },
        select: { filename: true, part: { select: { name: true } } },
      });
      return Object.fromEntries(files.map(({ filename, part }) => [filename, part?.name ?? null]));
    },
  };
}

describe("giving a part its files", () => {
  it("gives several to one part, and the page is told whose each file is", async () => {
    const { chartId, projectId, part, file } = await projectWith(
      ["January", "February"],
      ["feb.pdf", "feb.saga", "key.pdf"],
    );

    assertSuccess(
      await givePartFiles(projectId, part.February, {
        fileIds: [file["feb.pdf"], file["feb.saga"]],
      }),
    );

    const files = (await getChart(chartId))!.files;
    expect(Object.fromEntries(files.map((f) => [f.filename, f.partId]))).toEqual({
      "feb.pdf": part.February,
      "feb.saga": part.February,
      "key.pdf": null,
    });
  });

  it("moves a file that was another part's", async () => {
    const { projectId, part, file, given } = await projectWith(["January", "February"], ["a.pdf"]);
    await givePartFiles(projectId, part.January, { fileIds: [file["a.pdf"]] });

    assertSuccess(await givePartFiles(projectId, part.February, { fileIds: [file["a.pdf"]] }));
    expect(await given()).toEqual({ "a.pdf": "February" });
  });

  it("refuses another project's file, and gives none of those sent with it", async () => {
    const mine = await projectWith(["January"], ["mine.pdf"]);
    const other = await projectWith(["X"], ["other.pdf"]);

    const result = await givePartFiles(mine.projectId, mine.part.January, {
      fileIds: [mine.file["mine.pdf"], other.file["other.pdf"]],
    });

    assertFailure(result);
    expect(result.error).toBe(GONE);
    expect(await mine.given()).toEqual({ "mine.pdf": null });
    expect(await other.given()).toEqual({ "other.pdf": null });
  });

  it("refuses another project's part, and someone else's", async () => {
    const mine = await projectWith(["January"], ["mine.pdf"]);
    const other = await projectWith(["X"], ["other.pdf"]);
    const theirs = await projectWith(["Y"], ["theirs.pdf"], "user-2");

    const crossed = await givePartFiles(mine.projectId, other.part.X, {
      fileIds: [mine.file["mine.pdf"]],
    });
    const stolen = await givePartFiles(theirs.projectId, theirs.part.Y, {
      fileIds: [theirs.file["theirs.pdf"]],
    });

    assertFailure(crossed);
    expect(crossed.error).toBe("Part not found");
    assertFailure(stolen);
    expect(stolen.error).toBe("Part not found");
    expect(await mine.given()).toEqual({ "mine.pdf": null });
    expect(await theirs.given()).toEqual({ "theirs.pdf": null });
  });
});

describe("giving many parts their files in one save", () => {
  it("gives each file to the part picked beside it, and leaves the rest on the chart", async () => {
    const { projectId, part, file, given } = await projectWith(
      ["January", "February", "March"],
      ["scan1.pdf", "scan2.pdf", "key.pdf"],
    );

    assertSuccess(
      await giveFilesToParts(projectId, {
        gifts: [
          { partId: part.February, fileId: file["scan1.pdf"] },
          { partId: part.January, fileId: file["scan2.pdf"] },
        ],
      }),
    );
    expect(await given()).toEqual({
      "scan1.pdf": "February",
      "scan2.pdf": "January",
      "key.pdf": null,
    });
  });

  it("adds to the files a part has", async () => {
    const { projectId, part, file, given } = await projectWith(["January"], ["old.pdf", "new.pdf"]);
    await givePartFiles(projectId, part.January, { fileIds: [file["old.pdf"]] });

    assertSuccess(
      await giveFilesToParts(projectId, {
        gifts: [{ partId: part.January, fileId: file["new.pdf"] }],
      }),
    );
    expect(await given()).toEqual({ "old.pdf": "January", "new.pdf": "January" });
  });

  it("refuses another project's file or part, and gives nothing sent with it", async () => {
    const mine = await projectWith(["January", "February"], ["a.pdf", "b.pdf"]);
    const other = await projectWith(["X"], ["other.pdf"]);
    const good = { partId: mine.part.January, fileId: mine.file["a.pdf"] };

    const strangeFile = await giveFilesToParts(mine.projectId, {
      gifts: [good, { partId: mine.part.February, fileId: other.file["other.pdf"] }],
    });
    const strangePart = await giveFilesToParts(mine.projectId, {
      gifts: [good, { partId: other.part.X, fileId: mine.file["b.pdf"] }],
    });

    assertFailure(strangeFile);
    expect(strangeFile.error).toBe(GONE);
    assertFailure(strangePart);
    expect(strangePart.error).toBe("The parts have changed. Reload the page and pick again.");
    expect(await mine.given()).toEqual({ "a.pdf": null, "b.pdf": null });
    expect(await other.given()).toEqual({ "other.pdf": null });
  });

  it("refuses someone else's project", async () => {
    const theirs = await projectWith(["Y"], ["theirs.pdf"], "user-2");

    const result = await giveFilesToParts(theirs.projectId, {
      gifts: [{ partId: theirs.part.Y, fileId: theirs.file["theirs.pdf"] }],
    });

    assertFailure(result);
    expect(result.error).toBe("Project not found");
    expect(await theirs.given()).toEqual({ "theirs.pdf": null });
  });
});

describe("saving a part with its files", () => {
  it("takes one away and gives another in one save, and both stay on the chart", async () => {
    const { projectId, part, file, given } = await projectWith(["January"], ["old.pdf", "new.pdf"]);
    await givePartFiles(projectId, part.January, { fileIds: [file["old.pdf"]] });

    assertSuccess(
      await updatePart(projectId, part.January, {
        name: "January",
        ...NO_SIZE,
        fileIds: [file["new.pdf"]],
        takenFileIds: [file["old.pdf"]],
      }),
    );
    expect(await given()).toEqual({ "old.pdf": null, "new.pdf": "January" });
  });

  it("leaves its files alone when only the name is saved", async () => {
    const { projectId, part, file, given } = await projectWith(["January"], ["a.pdf"]);
    await givePartFiles(projectId, part.January, { fileIds: [file["a.pdf"]] });

    assertSuccess(await updatePart(projectId, part.January, { name: "Snow", ...NO_SIZE }));
    expect(await given()).toEqual({ "a.pdf": "Snow" });
  });

  it("does not take away a file another tab has since moved to another part", async () => {
    const { projectId, part, file, given } = await projectWith(["January", "February"], ["a.pdf"]);
    await givePartFiles(projectId, part.February, { fileIds: [file["a.pdf"]] });

    assertSuccess(
      await updatePart(projectId, part.January, {
        name: "January",
        ...NO_SIZE,
        takenFileIds: [file["a.pdf"]],
      }),
    );
    expect(await given()).toEqual({ "a.pdf": "February" });
  });

  it("saves nothing of the part when a file has gone", async () => {
    const { chartId, projectId, part } = await projectWith(["January"], []);

    const result = await updatePart(projectId, part.January, {
      name: "Snow",
      ...NO_SIZE,
      fileIds: ["gone"],
    });

    assertFailure(result);
    expect(result.error).toBe(GONE);
    expect((await getChart(chartId))!.project!.parts[0].name).toBe("January");
  });
});

describe("adding a part with its files", () => {
  it("gives them to the new part, not to one already there", async () => {
    const { projectId, file, given } = await projectWith(["January"], ["feb.pdf"]);

    assertSuccess(
      await addPart(projectId, { name: "February", ...NO_SIZE, fileIds: [file["feb.pdf"]] }),
    );
    expect(await given()).toEqual({ "feb.pdf": "February" });
  });

  it("adds no part when a file is another project's", async () => {
    const mine = await projectWith(["January"], []);
    const other = await projectWith(["X"], ["other.pdf"]);

    const result = await addPart(mine.projectId, {
      name: "February",
      ...NO_SIZE,
      fileIds: [other.file["other.pdf"]],
    });

    assertFailure(result);
    expect(result.error).toBe(GONE);
    expect((await getChart(mine.chartId))!.project!.parts).toHaveLength(1);
    expect(await other.given()).toEqual({ "other.pdf": null });
  });
});

it("keeps a removed part's files on the chart, given to no part", async () => {
  const { projectId, part, file, given } = await projectWith(["January"], ["a.pdf", "b.saga"]);
  await givePartFiles(projectId, part.January, { fileIds: [file["a.pdf"], file["b.saga"]] });

  assertSuccess(await removePart(projectId, part.January));
  expect(await given()).toEqual({ "a.pdf": null, "b.saga": null });
});
