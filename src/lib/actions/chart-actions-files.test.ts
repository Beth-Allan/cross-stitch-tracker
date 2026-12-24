/**
 * Files attached while a chart is being created: the create actions record what storage holds,
 * not what the form claimed, and refuse a file that is not this chart's to name.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { assertFailure, assertSuccess, createMockPrisma } from "@/__tests__/mocks";
import type { ChartFormInput } from "@/lib/validations/chart";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn().mockResolvedValue({ user: { id: "user-1", name: "Test", email: "test@test.com" } }),
}));

const mockPrisma = createMockPrisma();
vi.mock("@/lib/db", () => ({ prisma: mockPrisma }));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));

vi.mock("@/lib/actions/storage/image-storage", () => ({ processAndStoreImage: vi.fn() }));

const mockSend = vi.fn();
vi.mock("@/lib/r2", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/r2")>()),
  getReadTarget: async () => ({ client: { send: mockSend }, bucket: "test-bucket" }),
  getWriteTarget: () => ({ client: { send: mockSend }, bucket: "test-bucket" }),
}));

const FIFTY_ONE_MB = 53_477_376;

type StoredObject = { ContentLength: number; ContentType: string } | Error;

/** What storage answers for each key; a key it was not given is missing. */
function storageHolds(objects: Record<string, StoredObject>) {
  mockSend.mockImplementation(async (command: { input: { Key: string } }) => {
    if (command.constructor.name !== "HeadObjectCommand") return {};
    const stored = objects[command.input.Key];
    if (!stored) throw Object.assign(new Error("NotFound"), { name: "NotFound" });
    if (stored instanceof Error) throw stored;
    return stored;
  });
}

function deletedKeys(): string[] {
  return mockSend.mock.calls
    .map(([command]) => command)
    .filter((command) => command.constructor.name === "DeleteObjectCommand")
    .map((command) => command.input.Key);
}

function formWithFiles(files: { key: string; filename: string }[]): ChartFormInput {
  return {
    chart: {
      name: "Winter Robin",
      stitchCount: 5000,
      // A claim about the file rides along, as the form sends it, and must not be believed.
      fileKeys: files.map((file) => ({ ...file, mimeType: "image/png", fileSize: 1 })),
    },
    project: {},
  };
}

const PATTERN = { key: "files/unsaved/abc-pattern.pdf", filename: "pattern.pdf" };
const STORED_PDF = { ContentLength: 4096, ContentType: "application/pdf" };

describe.each([
  {
    action: "createChart",
    save: async (form: ChartFormInput) => (await import("./chart-actions")).createChart(form),
  },
  {
    action: "createChartWithSupplies",
    save: async (form: ChartFormInput) =>
      (await import("./chart-actions")).createChartWithSupplies(form, {}),
  },
])("$action with files attached", ({ save }) => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    mockPrisma.chartFile.findFirst.mockReset();
    mockPrisma.chart.create.mockResolvedValue({ id: "chart-1", project: { id: "project-1" } });
    mockPrisma.$transaction.mockImplementation(async (run: (tx: typeof mockPrisma) => unknown) =>
      run(mockPrisma),
    );
    storageHolds({ [PATTERN.key]: STORED_PDF });
  });

  it("records the size and type storage holds, not what the form claimed", async () => {
    const result = await save(formWithFiles([PATTERN]));

    assertSuccess(result);
    expect(mockPrisma.chartFile.createMany).toHaveBeenCalledWith({
      data: [
        {
          chartId: "chart-1",
          url: "files/unsaved/abc-pattern.pdf",
          filename: "pattern.pdf",
          mimeType: "application/pdf",
          fileSize: 4096,
        },
      ],
    });
  });

  it("refuses a file that never reached storage, and names it", async () => {
    storageHolds({});

    const result = await save(formWithFiles([PATTERN]));

    assertFailure(result);
    expect(result.error).toContain("pattern.pdf");
    expect(result.error).toContain("could not be found in storage");
    expect(mockPrisma.chart.create).not.toHaveBeenCalled();
  });

  it("says storage could not be reached when it is storage that failed, and removes nothing", async () => {
    storageHolds({ [PATTERN.key]: new Error("connect ETIMEDOUT") });

    const result = await save(formWithFiles([PATTERN]));

    assertFailure(result);
    expect(result.error).toContain("could not be reached");
    expect(result.error).not.toContain("could not be found");
    expect(mockPrisma.chart.create).not.toHaveBeenCalled();
    expect(deletedKeys()).toEqual([]);
  });

  it("names the one file it refuses, removes that upload and leaves the good one for the next save", async () => {
    const huge = { key: "files/unsaved/def-huge.pdf", filename: "huge.pdf" };
    storageHolds({
      [PATTERN.key]: STORED_PDF,
      [huge.key]: { ContentLength: FIFTY_ONE_MB, ContentType: "application/pdf" },
    });

    const result = await save(formWithFiles([PATTERN, huge]));

    assertFailure(result);
    expect(result.error).toContain("huge.pdf");
    expect(result.error).toContain("too large");
    expect(result.error).not.toContain("pattern.pdf");
    expect(mockPrisma.chart.create).not.toHaveBeenCalled();
    expect(deletedKeys()).toEqual(["files/unsaved/def-huge.pdf"]);
  });

  it("refuses a stored type outside the accepted list, whatever the filename says", async () => {
    storageHolds({ [PATTERN.key]: { ContentLength: 4096, ContentType: "text/html" } });

    const result = await save(formWithFiles([PATTERN]));

    assertFailure(result);
    expect(result.error).toContain("pattern.pdf");
    expect(result.error).toContain("Unsupported file type");
    expect(mockPrisma.chart.create).not.toHaveBeenCalled();
  });

  it("refuses a key in another chart's folder, touching nothing in storage", async () => {
    const result = await save(
      formWithFiles([{ key: "files/chart-2/abc-theirs.pdf", filename: "theirs.pdf" }]),
    );

    assertFailure(result);
    expect(result.error).toContain("“theirs.pdf” belongs to another chart");
    expect(mockPrisma.chart.create).not.toHaveBeenCalled();
    expect(mockSend).not.toHaveBeenCalled();
  });

  it("refuses an unsaved key a saved file already uses, touching nothing in storage", async () => {
    mockPrisma.chartFile.findFirst.mockResolvedValue({ url: PATTERN.key });

    const result = await save(formWithFiles([PATTERN]));

    assertFailure(result);
    expect(result.error).toContain("“pattern.pdf” is already attached to a chart");
    expect(mockPrisma.chartFile.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { url: { in: ["files/unsaved/abc-pattern.pdf"] } } }),
    );
    expect(mockPrisma.chart.create).not.toHaveBeenCalled();
    expect(mockSend).not.toHaveBeenCalled();
  });

  it("refuses the same upload attached twice, which would be two rows sharing one file", async () => {
    const result = await save(formWithFiles([PATTERN, { ...PATTERN, filename: "again.pdf" }]));

    assertFailure(result);
    expect(result.error).toContain("“again.pdf” is attached twice");
    expect(mockPrisma.chart.create).not.toHaveBeenCalled();
    expect(mockSend).not.toHaveBeenCalled();
  });
});
