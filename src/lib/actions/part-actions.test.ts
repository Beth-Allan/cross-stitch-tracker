import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  assertFailure,
  assertSuccess,
  createMockPrisma,
  unvalidatedPayload,
} from "@/__tests__/mocks";

const mockAuth = vi.fn();
vi.mock("@/lib/auth", () => ({ auth: mockAuth }));

const mockPrisma = createMockPrisma();
vi.mock("@/lib/db", () => ({ prisma: mockPrisma }));

const mockRevalidatePath = vi.fn();
const mockRevalidateTag = vi.fn();
vi.mock("next/cache", () => ({
  revalidatePath: mockRevalidatePath,
  revalidateTag: mockRevalidateTag,
}));

// What a picture leaves in storage is proved in `src/__tests__/part-pictures.test.ts`
vi.mock("@/lib/actions/storage/image-storage", () => ({
  isPartsOwnUpload: vi.fn().mockResolvedValue(true),
  processAndStoreImage: vi.fn().mockResolvedValue({
    success: true,
    optimizedKey: "parts/part-1/optimized.webp",
    thumbnailKey: "parts/part-1/thumbnail.webp",
  }),
}));
vi.mock("@/lib/r2", () => ({ discardStoredObjects: vi.fn() }));

const {
  addPart,
  addParts,
  changePartColours,
  changePartPicture,
  finishPart,
  finishParts,
  finishProject,
  followPartsSum,
  giveFilesToParts,
  givePartFiles,
  keepOwnCount,
  movePart,
  removePart,
  undoFinishPart,
  updatePart,
} = await import("./part-actions");

const HERS = { userId: "user-1", chartId: "chart-1", startingStitches: 0, parts: [] };
const SOMEONE_ELSES = { userId: "user-2", chartId: "chart-9" };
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
const NO_SIZE = { stitchCount: null, stitchesWide: null, stitchesHigh: null };

function expectNothingWritten() {
  expect(mockPrisma.projectPart.createMany).not.toHaveBeenCalled();
  expect(mockPrisma.projectPart.update).not.toHaveBeenCalled();
  expect(mockPrisma.projectPart.updateMany).not.toHaveBeenCalled();
  expect(mockPrisma.projectPart.delete).not.toHaveBeenCalled();
  expect(mockPrisma.project.update).not.toHaveBeenCalled();
  expect(mockPrisma.chart.update).not.toHaveBeenCalled();
  expect(mockPrisma.chartFile.updateMany).not.toHaveBeenCalled();
  expect(mockRevalidateTag).not.toHaveBeenCalled();
}

function expectRefreshed() {
  expect(mockRevalidatePath).toHaveBeenCalledWith("/charts/chart-1");
  expect(mockRevalidateTag).toHaveBeenCalledWith("stats", { expire: 0 });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockAuth.mockResolvedValue({ user: { id: "user-1", name: "Test", email: "test@test.com" } });
  mockPrisma.project.findUnique.mockResolvedValue(HERS);
  mockPrisma.projectPart.findUnique.mockResolvedValue({ projectId: "proj-1", project: HERS });
  mockPrisma.projectPart.aggregate.mockResolvedValue({ _max: { sortOrder: null } });
  mockPrisma.projectPart.createMany.mockResolvedValue({ count: 1 });
  mockPrisma.projectPart.update.mockResolvedValue({});
  mockPrisma.projectPart.updateMany.mockResolvedValue({ count: 1 });
  mockPrisma.projectPart.delete.mockResolvedValue({});
  mockPrisma.chartFile.updateMany.mockResolvedValue({ count: 1 });
  mockPrisma.stitchSession.aggregate.mockResolvedValue({ _sum: { stitchCount: 0 } });
  mockPrisma.project.update.mockResolvedValue({ stitchesCompleted: 0 });
});

describe("addParts", () => {
  it("refuses when signed out", async () => {
    mockAuth.mockResolvedValueOnce(null);
    await expect(addParts("proj-1", { names: ["January"] })).rejects.toThrow("Unauthorized");
    expectNothingWritten();
  });

  it("adds twelve in one go, in the order given", async () => {
    const result = await addParts("proj-1", { names: MONTHS });

    assertSuccess(result);
    expect(mockPrisma.projectPart.createMany).toHaveBeenCalledTimes(1);
    const { data } = mockPrisma.projectPart.createMany.mock.calls[0][0];
    expect(data).toHaveLength(12);
    expect(data[0]).toEqual({ projectId: "proj-1", name: "January", sortOrder: 0 });
    expect(data[11]).toEqual({ projectId: "proj-1", name: "December", sortOrder: 11 });
  });

  it("puts new parts after the ones already there", async () => {
    mockPrisma.projectPart.aggregate.mockResolvedValueOnce({ _max: { sortOrder: 4 } });
    await addParts("proj-1", { names: ["Border", "Corner"] });

    const { data } = mockPrisma.projectPart.createMany.mock.calls[0][0];
    expect(data.map((p: { sortOrder: number }) => p.sortOrder)).toEqual([5, 6]);
  });

  it("holds the project's order before reading its end", async () => {
    await addParts("proj-1", { names: ["Border"] });

    const [held] = mockPrisma.$queryRaw.mock.invocationCallOrder;
    const [read] = mockPrisma.projectPart.aggregate.mock.invocationCallOrder;
    expect(held).toBeLessThan(read);
  });

  it("refuses a project that is not hers", async () => {
    mockPrisma.project.findUnique.mockResolvedValueOnce(SOMEONE_ELSES);
    const result = await addParts("proj-9", { names: ["January"] });

    assertFailure(result);
    expect(result.error).toBe("Project not found");
    expectNothingWritten();
  });

  it.each([
    ["a blank name", { names: ["January", "   "] }, "Every part needs a name"],
    ["no parts", { names: [] }, "Add at least one part"],
    ["over a hundred", { names: Array(101).fill("x") }, "You can add up to 100 parts at a time"],
    [
      "a name past its limit",
      { names: ["x".repeat(201)] },
      "Name is too long. It can be up to 200 characters.",
    ],
  ])("refuses %s", async (_, input, error) => {
    const result = await addParts("proj-1", input);

    assertFailure(result);
    expect(result.error).toBe(error);
    expectNothingWritten();
  });

  it("addParts calls revalidateTag('stats') after adding", async () => {
    await addParts("proj-1", { names: ["January"] });
    expectRefreshed();
  });

  it("says so when the save fails", async () => {
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    mockPrisma.projectPart.createMany.mockRejectedValueOnce(new Error("down"));
    const result = await addParts("proj-1", { names: ["January"] });

    assertFailure(result);
    expect(result.error).toBe("Failed to add parts");
    expect(mockRevalidateTag).not.toHaveBeenCalled();
  });
});

describe("addPart", () => {
  it("refuses when signed out", async () => {
    mockAuth.mockResolvedValueOnce(null);
    await expect(addPart("proj-1", { name: "April", ...NO_SIZE })).rejects.toThrow("Unauthorized");
    expectNothingWritten();
  });

  it("adds one after the last, with its size", async () => {
    mockPrisma.projectPart.aggregate.mockResolvedValueOnce({ _max: { sortOrder: 2 } });
    const result = await addPart("proj-1", {
      name: " April ",
      stitchCount: null,
      stitchesWide: 45,
      stitchesHigh: 60,
    });

    assertSuccess(result);
    expect(mockPrisma.projectPart.createMany).toHaveBeenCalledWith({
      data: [
        {
          projectId: "proj-1",
          name: "April",
          stitchCount: null,
          stitchesWide: 45,
          stitchesHigh: 60,
          sortOrder: 3,
        },
      ],
    });
  });

  it("refuses a project that is not hers", async () => {
    mockPrisma.project.findUnique.mockResolvedValueOnce(SOMEONE_ELSES);
    const result = await addPart("proj-9", { name: "April", ...NO_SIZE });

    assertFailure(result);
    expect(result.error).toBe("Project not found");
    expectNothingWritten();
  });

  it("refuses a blank name", async () => {
    const result = await addPart("proj-1", { name: " ", ...NO_SIZE });

    assertFailure(result);
    expect(result.error).toBe("Every part needs a name");
    expectNothingWritten();
  });

  it("addPart calls revalidateTag('stats') after adding", async () => {
    await addPart("proj-1", { name: "April", ...NO_SIZE });
    expectRefreshed();
  });
});

describe("givePartFiles", () => {
  it("refuses when signed out", async () => {
    mockAuth.mockResolvedValueOnce(null);
    await expect(givePartFiles("proj-1", "part-1", { fileIds: ["file-1"] })).rejects.toThrow(
      "Unauthorized",
    );
    expectNothingWritten();
  });

  it("refreshes the page and calls revalidateTag('stats')", async () => {
    assertSuccess(await givePartFiles("proj-1", "part-1", { fileIds: ["file-1"] }));
    expectRefreshed();
  });

  it.each([
    ["no file", { fileIds: [] }, "Pick at least one file"],
    [
      "over a hundred",
      { fileIds: Array.from({ length: 101 }, (_, i) => `file-${i}`) },
      "You can add up to 100 files at a time",
    ],
  ])("refuses %s", async (_, input, error) => {
    const result = await givePartFiles("proj-1", "part-1", input);

    assertFailure(result);
    expect(result.error).toBe(error);
    expectNothingWritten();
  });

  it("changes nothing on the page when a file has gone", async () => {
    mockPrisma.chartFile.updateMany.mockResolvedValueOnce({ count: 0 });

    assertFailure(await givePartFiles("proj-1", "part-1", { fileIds: ["file-1"] }));
    expect(mockRevalidateTag).not.toHaveBeenCalled();
  });
});

describe("changePartColours", () => {
  beforeEach(() => {
    mockPrisma.projectThread.findMany.mockResolvedValue([{ id: "pt-1" }]);
    mockPrisma.projectBead.findMany.mockResolvedValue([]);
    mockPrisma.projectSpecialty.findMany.mockResolvedValue([]);
  });

  it("refuses when signed out", async () => {
    mockAuth.mockResolvedValueOnce(null);
    await expect(changePartColours("proj-1", "part-1", { colourIds: ["pt-1"] })).rejects.toThrow(
      "Unauthorized",
    );
    expect(mockPrisma.projectPartThread.createMany).not.toHaveBeenCalled();
    expectNothingWritten();
  });

  it("changePartColours calls revalidateTag('stats') after saving", async () => {
    assertSuccess(await changePartColours("proj-1", "part-1", { colourIds: ["pt-1"] }));
    expectRefreshed();
  });

  it("changes nothing on the page when a colour has gone", async () => {
    mockPrisma.projectThread.findMany.mockResolvedValue([]);
    const result = await changePartColours("proj-1", "part-1", { colourIds: ["pt-1"] });

    assertFailure(result);
    expect(result.error).toBe("A colour has gone. Reload the page and pick again.");
    expect(mockRevalidateTag).not.toHaveBeenCalled();
  });

  it("refuses more colours than one save takes, in words she can read", async () => {
    const colourIds = Array.from({ length: 1001 }, (_, index) => `pt-${index}`);
    const result = await changePartColours("proj-1", "part-1", { colourIds });

    assertFailure(result);
    expect(result.error).toBe("You can tick up to 1,000 colours at a time");
    expect(mockPrisma.projectPartThread.createMany).not.toHaveBeenCalled();
  });

  it("refuses an id that is not text", async () => {
    const result = await changePartColours(
      "proj-1",
      "part-1",
      unvalidatedPayload({ colourIds: [{ not: "x" }] }),
    );

    assertFailure(result);
    expect(mockPrisma.projectThread.findMany).not.toHaveBeenCalled();
  });
});

describe("giveFilesToParts", () => {
  const GIFT = { partId: "part-1", fileId: "file-1" };

  beforeEach(() => {
    mockPrisma.projectPart.count.mockResolvedValue(1);
  });

  it("refuses when signed out", async () => {
    mockAuth.mockResolvedValueOnce(null);
    await expect(giveFilesToParts("proj-1", { gifts: [GIFT] })).rejects.toThrow("Unauthorized");
    expectNothingWritten();
  });

  it("giveFilesToParts calls revalidateTag('stats') after saving", async () => {
    assertSuccess(await giveFilesToParts("proj-1", { gifts: [GIFT] }));
    expectRefreshed();
  });

  it.each([
    ["no file", [], "Pick at least one file"],
    [
      "over a hundred",
      Array.from({ length: 101 }, (_, i) => ({ partId: "part-1", fileId: `file-${i}` })),
      "You can add up to 100 files at a time",
    ],
  ])("refuses %s", async (_, gifts, error) => {
    const result = await giveFilesToParts("proj-1", { gifts });

    assertFailure(result);
    expect(result.error).toBe(error);
    expectNothingWritten();
  });

  it("changes nothing on the page when a part has gone", async () => {
    mockPrisma.projectPart.count.mockResolvedValueOnce(0);

    assertFailure(await giveFilesToParts("proj-1", { gifts: [GIFT] }));
    expectNothingWritten();
  });
});

describe("updatePart", () => {
  it("refuses when signed out", async () => {
    mockAuth.mockResolvedValueOnce(null);
    await expect(updatePart("proj-1", "part-1", { name: "May", ...NO_SIZE })).rejects.toThrow(
      "Unauthorized",
    );
    expectNothingWritten();
  });

  it("saves the name and size, reading 0 as no size", async () => {
    const result = await updatePart("proj-1", "part-1", {
      name: "May",
      stitchCount: 0,
      stitchesWide: 40,
      stitchesHigh: 50,
    });

    assertSuccess(result);
    expect(mockPrisma.projectPart.update).toHaveBeenCalledWith({
      where: { id: "part-1", projectId: "proj-1" },
      data: { name: "May", stitchCount: null, stitchesWide: 40, stitchesHigh: 50 },
    });
  });

  it.each([
    ["a part that is gone", null],
    ["another project's part", { projectId: "proj-2", project: HERS }],
    ["a part of someone else's project", { projectId: "proj-1", project: SOMEONE_ELSES }],
  ])("refuses to change %s", async (_, found) => {
    mockPrisma.projectPart.findUnique.mockResolvedValueOnce(found);
    const result = await updatePart("proj-1", "part-1", { name: "May", ...NO_SIZE });

    assertFailure(result);
    expect(result.error).toBe("Part not found");
    expectNothingWritten();
  });

  it.each([
    ["a size below zero", { stitchesWide: -4 }, "Width can't be below zero."],
    ["a fraction", { stitchCount: 12.5 }, "Stitch count must be a whole number."],
    [
      "a size no column holds",
      { stitchesHigh: 2_147_483_648 },
      "Height is too big to save. The largest number it can hold is 2,147,483,647.",
    ],
  ])("refuses %s", async (_, size, error) => {
    const result = await updatePart("proj-1", "part-1", { name: "May", ...NO_SIZE, ...size });

    assertFailure(result);
    expect(result.error).toBe(error);
    expectNothingWritten();
  });

  it("updatePart calls revalidateTag('stats') after saving", async () => {
    await updatePart("proj-1", "part-1", { name: "May", ...NO_SIZE });
    expectRefreshed();
  });
});

describe("removePart", () => {
  it("refuses when signed out", async () => {
    mockAuth.mockResolvedValueOnce(null);
    await expect(removePart("proj-1", "part-1")).rejects.toThrow("Unauthorized");
    expectNothingWritten();
  });

  it("removes the part from its own project", async () => {
    const result = await removePart("proj-1", "part-1");

    assertSuccess(result);
    expect(mockPrisma.projectPart.delete).toHaveBeenCalledWith({
      where: { id: "part-1", projectId: "proj-1" },
    });
  });

  it.each([
    ["another project's part", { projectId: "proj-2", project: HERS }],
    ["a part of someone else's project", { projectId: "proj-1", project: SOMEONE_ELSES }],
  ])("refuses to remove %s", async (_, found) => {
    mockPrisma.projectPart.findUnique.mockResolvedValueOnce(found);
    const result = await removePart("proj-1", "part-1");

    assertFailure(result);
    expect(result.error).toBe("Part not found");
    expectNothingWritten();
  });

  it("refuses an id that is not text", async () => {
    const result = await removePart("proj-1", unvalidatedPayload({ not: "x" }));

    assertFailure(result);
    expectNothingWritten();
  });

  it("removePart calls revalidateTag('stats') after removing", async () => {
    await removePart("proj-1", "part-1");
    expectRefreshed();
  });
});

// What a finish does to the project's progress is proved on a real database, in
// `src/__tests__/part-finish.test.ts`
describe.each([
  ["finishPart", () => finishPart("proj-1", "part-1", { finishDate: "2026-03-28" })],
  ["undoFinishPart", () => undoFinishPart("proj-1", "part-1")],
])("%s", (_, write) => {
  it("refuses when signed out", async () => {
    mockAuth.mockResolvedValueOnce(null);
    await expect(write()).rejects.toThrow("Unauthorized");
    expectNothingWritten();
  });

  it.each([
    ["a part that is gone", null],
    ["another project's part", { projectId: "proj-2", project: HERS }],
    ["a part of someone else's project", { projectId: "proj-1", project: SOMEONE_ELSES }],
  ])("refuses %s", async (_, found) => {
    mockPrisma.projectPart.findUnique.mockResolvedValueOnce(found);
    const result = await write();

    assertFailure(result);
    expect(result.error).toBe("Part not found");
    expectNothingWritten();
  });
});

describe("cache invalidation on a finish", () => {
  it("finishPart calls revalidateTag('stats') after saving", async () => {
    assertSuccess(await finishPart("proj-1", "part-1", { finishDate: null }));
    expectRefreshed();
  });

  it("undoFinishPart calls revalidateTag('stats') after saving", async () => {
    assertSuccess(await undoFinishPart("proj-1", "part-1"));
    expectRefreshed();
  });

  it("finishParts calls revalidateTag('stats') after saving", async () => {
    assertSuccess(await finishParts("proj-1", { partIds: ["part-1"], finishDate: null }));
    expectRefreshed();
  });

  it("finishProject calls revalidateTag('stats') after saving", async () => {
    assertSuccess(await finishProject("proj-1", { finishDate: null }));
    expectRefreshed();
  });
});

// A move holds the project and then its parts. A write that took a part first could leave the two
// waiting on each other, and the database would refuse one of them
describe("a write that moves the project's progress holds the project first", () => {
  it.each([
    ["finishPart", () => finishPart("proj-1", "part-1", { finishDate: null }), "updateMany"],
    [
      "finishParts",
      () => finishParts("proj-1", { partIds: ["part-1"], finishDate: null }),
      "updateMany",
    ],
    ["undoFinishPart", () => undoFinishPart("proj-1", "part-1"), "update"],
    ["updatePart", () => updatePart("proj-1", "part-1", { name: "May", ...NO_SIZE }), "update"],
    ["removePart", () => removePart("proj-1", "part-1"), "delete"],
  ] as const)("%s", async (_, write, firstWrite) => {
    assertSuccess(await write());

    const [held] = mockPrisma.$queryRaw.mock.invocationCallOrder;
    const [written] = mockPrisma.projectPart[firstWrite].mock.invocationCallOrder;
    expect(held).toBeLessThan(written);
  });
});

// Two saves at once would otherwise both start from the same skeins, or the same old picture. The real
// database cannot show it: it has one connection, so one save always ends before the other starts
describe("a save worked out from what is already there holds the project before reading it", () => {
  it("changePartColours", async () => {
    mockPrisma.projectThread.findMany.mockResolvedValueOnce([{ id: "pt-1" }]);
    mockPrisma.projectBead.findMany.mockResolvedValueOnce([]);
    mockPrisma.projectSpecialty.findMany.mockResolvedValueOnce([]);

    assertSuccess(await changePartColours("proj-1", "part-1", { colourIds: ["pt-1"] }));

    const [held] = mockPrisma.$queryRaw.mock.invocationCallOrder;
    const [read] = mockPrisma.projectPartThread.groupBy.mock.invocationCallOrder;
    expect(held).toBeLessThan(read);
  });

  it("changePartPicture", async () => {
    mockPrisma.projectPart.findUniqueOrThrow.mockResolvedValueOnce({
      pictureKey: null,
      thumbnailKey: null,
    });

    assertSuccess(
      await changePartPicture("proj-1", "part-1", { pictureKey: "parts/part-1/raw.jpg" }),
    );

    const [held] = mockPrisma.$queryRaw.mock.invocationCallOrder;
    const [read] = mockPrisma.projectPart.findUniqueOrThrow.mock.invocationCallOrder;
    expect(held).toBeLessThan(read);
  });
});

it.each([
  ["a stale Mark finished", false],
  ["a stale Change date", true],
])("finishPart refreshes nothing when it refuses %s", async (_, changesDate) => {
  mockPrisma.projectPart.updateMany.mockResolvedValueOnce({ count: 0 });

  const result = await finishPart("proj-1", "part-1", { finishDate: null, changesDate });

  assertFailure(result);
  expect(result.error).toBe("The parts have changed. Reload the page and pick again.");
  expect(mockPrisma.project.update).not.toHaveBeenCalled();
  expect(mockRevalidatePath).not.toHaveBeenCalled();
  expect(mockRevalidateTag).not.toHaveBeenCalled();
});

describe("finishPart's date", () => {
  it.each([
    ["one that is not a day", "2026-02-31", "Finish date doesn't look right. Check the year."],
    ["one in the future", "2999-01-01", "Finish date cannot be in the future"],
  ])("refuses %s", async (_, finishDate, error) => {
    const result = await finishPart("proj-1", "part-1", { finishDate });

    assertFailure(result);
    expect(result.error).toBe(error);
    expectNothingWritten();
  });
});

// What they save, and when the offer comes, is proved on a real database, in
// `src/__tests__/part-finish.test.ts`
describe.each([
  [
    "finishParts",
    (finishDate: string | null) => finishParts("proj-1", { partIds: ["part-1"], finishDate }),
  ],
  ["finishProject", (finishDate: string | null) => finishProject("proj-1", { finishDate })],
])("%s", (_, write) => {
  it("refuses when signed out", async () => {
    mockAuth.mockResolvedValueOnce(null);
    await expect(write(null)).rejects.toThrow("Unauthorized");
    expectNothingWritten();
  });

  it.each([
    ["a project that is gone", null],
    ["someone else's project", SOMEONE_ELSES],
  ])("refuses %s", async (_, found) => {
    mockPrisma.project.findUnique.mockResolvedValueOnce(found);
    const result = await write(null);

    assertFailure(result);
    expect(result.error).toBe("Project not found");
    expectNothingWritten();
  });

  it("refuses a day in the future", async () => {
    const result = await write("2999-01-01");

    assertFailure(result);
    expect(result.error).toBe("Finish date cannot be in the future");
    expectNothingWritten();
  });
});

it("finishParts refuses an empty pick", async () => {
  const result = await finishParts("proj-1", { partIds: [], finishDate: null });

  assertFailure(result);
  expect(result.error).toBe("Pick at least one part");
  expectNothingWritten();
});

// Where the parts end up is proved on a real database, in `src/__tests__/parts-order.test.ts`
describe("movePart", () => {
  const toFirst = { afterPartId: null };

  beforeEach(() => {
    mockPrisma.projectPart.aggregate.mockResolvedValue({ _min: { sortOrder: 0 } });
  });

  it("refuses when signed out", async () => {
    mockAuth.mockResolvedValueOnce(null);
    await expect(movePart("proj-1", "part-1", toFirst)).rejects.toThrow("Unauthorized");
    expectNothingWritten();
  });

  it.each([
    ["a part that is gone", null],
    ["another project's part", { projectId: "proj-2", project: HERS }],
    ["a part of someone else's project", { projectId: "proj-1", project: SOMEONE_ELSES }],
  ])("refuses to move %s", async (_, found) => {
    mockPrisma.projectPart.findUnique.mockResolvedValueOnce(found);
    const result = await movePart("proj-1", "part-1", toFirst);

    assertFailure(result);
    expect(result.error).toBe("Part not found");
    expectNothingWritten();
  });

  it.each([
    ["no place at all", {}],
    ["a place that is not text", { afterPartId: 3 }],
    ["a blank place", { afterPartId: " " }],
  ])("refuses %s", async (_, input) => {
    const result = await movePart("proj-1", "part-1", unvalidatedPayload(input));

    assertFailure(result);
    expect(result.error).toBe("Pick where it should go");
    expectNothingWritten();
  });

  it("holds the project's order before reading it, so two tabs cannot give one place twice", async () => {
    assertSuccess(await movePart("proj-1", "part-1", toFirst));

    const [held] = mockPrisma.$queryRaw.mock.invocationCallOrder;
    const [read] = mockPrisma.projectPart.aggregate.mock.invocationCallOrder;
    expect(held).toBeLessThan(read);
  });

  it("movePart calls revalidateTag('stats') after moving", async () => {
    await movePart("proj-1", "part-1", toFirst);
    expectRefreshed();
  });

  it("says so when the save fails", async () => {
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    mockPrisma.projectPart.update.mockRejectedValueOnce(new Error("down"));
    const result = await movePart("proj-1", "part-1", toFirst);

    assertFailure(result);
    expect(result.error).toBe("Failed to move part");
    expect(mockRevalidateTag).not.toHaveBeenCalled();
  });
});

describe("when her count and the parts disagree", () => {
  const counted = (stitchCount: number | null) => ({
    stitchCount,
    stitchesWide: null,
    stitchesHigh: null,
  });
  const DISAGREEING = {
    ...HERS,
    partsExpected: 2,
    parts: [counted(6000), counted(6400)],
    chart: { stitchCount: 10000, stitchesWide: 100, stitchesHigh: 150 },
  };
  const SEEN = { ownCount: 10000, partsSum: 12400 };
  const REFUSED = [
    {
      what: "a project that is not hers",
      found: { ...DISAGREEING, ...SOMEONE_ELSES },
      error: "Project not found",
    },
    { what: "a project that is gone", found: null, error: "Project not found" },
    {
      what: "parts that add up to something else by now",
      found: { ...DISAGREEING, parts: [counted(6100), counted(6400)] },
      error: "These numbers have changed. Reload the page and look again.",
    },
    {
      what: "parts that are not all in any more",
      found: { ...DISAGREEING, partsExpected: 3 },
      error: "These numbers have changed. Reload the page and look again.",
    },
    {
      what: "a count she has corrected since the page loaded",
      found: { ...DISAGREEING, chart: { ...DISAGREEING.chart, stitchCount: 12000 } },
      error: "These numbers have changed. Reload the page and look again.",
    },
  ];

  beforeEach(() => {
    mockPrisma.project.findUnique.mockResolvedValue(DISAGREEING);
    mockPrisma.project.update.mockResolvedValue({});
    mockPrisma.chart.update.mockResolvedValue({});
  });

  // The other tab's save lands between this one's first look and its hold on the project
  it.each([
    ["keepOwnCount", keepOwnCount],
    ["followPartsSum", followPartsSum],
  ])("%s judges the counts it reads once it holds the project", async (_, settle) => {
    mockPrisma.$queryRaw.mockImplementationOnce(async () => {
      mockPrisma.project.findUnique.mockResolvedValue({
        ...DISAGREEING,
        chart: { ...DISAGREEING.chart, stitchCount: 12000 },
      });
      return [];
    });

    const result = await settle("proj-1", SEEN);

    assertFailure(result);
    expect(result.error).toBe("These numbers have changed. Reload the page and look again.");
    expectNothingWritten();
  });

  it.each([
    ["keepOwnCount", keepOwnCount, () => mockPrisma.project.update],
    ["followPartsSum", followPartsSum, () => mockPrisma.chart.update],
  ])("%s holds the project, then reads, then writes", async (_, settle, written) => {
    assertSuccess(await settle("proj-1", SEEN));

    const [held] = mockPrisma.$queryRaw.mock.invocationCallOrder;
    const read = mockPrisma.project.findUnique.mock.invocationCallOrder.at(-1)!;
    expect(held).toBeLessThan(read);
    expect(read).toBeLessThan(written().mock.invocationCallOrder[0]);
  });

  describe("keepOwnCount", () => {
    it("refuses when signed out", async () => {
      mockAuth.mockResolvedValueOnce(null);
      await expect(keepOwnCount("proj-1", SEEN)).rejects.toThrow("Unauthorized");
      expectNothingWritten();
    });

    it("remembers the sum she kept her count against, and leaves the count alone", async () => {
      assertSuccess(await keepOwnCount("proj-1", SEEN));

      expect(mockPrisma.project.update).toHaveBeenCalledWith({
        where: { id: "proj-1" },
        data: { partsSumKept: 12400 },
      });
      expect(mockPrisma.chart.update).not.toHaveBeenCalled();
    });

    it("works on a chart with no width × height", async () => {
      const chart = { stitchCount: 10000, stitchesWide: 0, stitchesHigh: 0 };
      mockPrisma.project.findUnique.mockResolvedValue({ ...DISAGREEING, chart });
      assertSuccess(await keepOwnCount("proj-1", SEEN));
    });

    it.each(REFUSED)("refuses $what", async ({ found, error }) => {
      mockPrisma.project.findUnique.mockResolvedValue(found);
      const result = await keepOwnCount("proj-1", SEEN);

      assertFailure(result);
      expect(result.error).toBe(error);
      expectNothingWritten();
    });

    it("refuses a sum that is not a number", async () => {
      assertFailure(
        await keepOwnCount("proj-1", unvalidatedPayload({ ...SEEN, partsSum: "12400" })),
      );
      expectNothingWritten();
    });

    it("keepOwnCount calls revalidateTag('stats') after saving", async () => {
      await keepOwnCount("proj-1", SEEN);
      expectRefreshed();
    });

    it("says so when the save fails", async () => {
      vi.spyOn(console, "error").mockImplementationOnce(() => {});
      mockPrisma.project.update.mockRejectedValueOnce(new Error("down"));
      const result = await keepOwnCount("proj-1", SEEN);

      assertFailure(result);
      expect(result.error).toBe("Failed to keep the stitch count");
      expect(mockRevalidateTag).not.toHaveBeenCalled();
    });
  });

  describe("followPartsSum", () => {
    it("refuses when signed out", async () => {
      mockAuth.mockResolvedValueOnce(null);
      await expect(followPartsSum("proj-1", SEEN)).rejects.toThrow("Unauthorized");
      expectNothingWritten();
    });

    it("clears the count she typed, and never types the sum in for her", async () => {
      assertSuccess(await followPartsSum("proj-1", SEEN));

      expect(mockPrisma.chart.update).toHaveBeenCalledWith({
        where: { id: "chart-1" },
        data: { stitchCount: 0, stitchCountApproximate: false },
      });
    });

    it.each([
      ...REFUSED,
      {
        what: "a chart with no width × height, which could not be saved again without its count",
        found: {
          ...DISAGREEING,
          chart: { stitchCount: 10000, stitchesWide: 100, stitchesHigh: 0 },
        },
        error: "Add the chart's width × height first",
      },
    ])("refuses $what", async ({ found, error }) => {
      mockPrisma.project.findUnique.mockResolvedValue(found);
      const result = await followPartsSum("proj-1", SEEN);

      assertFailure(result);
      expect(result.error).toBe(error);
      expectNothingWritten();
    });

    it("refuses a sum that is not a number", async () => {
      assertFailure(
        await followPartsSum("proj-1", unvalidatedPayload({ ...SEEN, partsSum: null })),
      );
      expectNothingWritten();
    });

    it("followPartsSum calls revalidateTag('stats') after saving", async () => {
      await followPartsSum("proj-1", SEEN);
      expectRefreshed();
    });

    it("says so when the save fails", async () => {
      vi.spyOn(console, "error").mockImplementationOnce(() => {});
      mockPrisma.chart.update.mockRejectedValueOnce(new Error("down"));
      const result = await followPartsSum("proj-1", SEEN);

      assertFailure(result);
      expect(result.error).toBe("Failed to use the parts' total");
      expect(mockRevalidateTag).not.toHaveBeenCalled();
    });
  });
});
