import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMockPrisma } from "@/__tests__/mocks";

const mockPrisma = createMockPrisma();
vi.mock("@/lib/db", () => ({ prisma: mockPrisma }));

const mockSend = vi.fn();
vi.mock("@/lib/r2", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/r2")>()),
  getReadTarget: async () => ({ client: { send: mockSend }, bucket: "test-bucket" }),
  getWriteTarget: () => ({ client: { send: mockSend }, bucket: "test-bucket" }),
}));

const UPLOAD = { key: "files/unsaved/abc-page.pdf", filename: "page.pdf" };

function sentCommands(): string[] {
  return mockSend.mock.calls.map(([command]) => command.constructor.name);
}

describe("verifyStoredChartFile on a file it refuses", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.chartFile.findFirst.mockReset();
    mockSend.mockReset();
    mockSend.mockResolvedValue({ ContentLength: 2048, ContentType: "text/html" });
  });

  it("removes the upload when no saved file names it", async () => {
    const { verifyStoredChartFile } = await import("./chart-file-verification");

    expect((await verifyStoredChartFile(UPLOAD)).status).toBe("refused");
    expect(sentCommands()).toEqual(["HeadObjectCommand", "DeleteObjectCommand"]);
  });

  it("leaves the object alone when a saved file names it, whatever the caller checked", async () => {
    const { verifyStoredChartFile } = await import("./chart-file-verification");
    mockPrisma.chartFile.findFirst.mockResolvedValue({ url: UPLOAD.key });

    expect((await verifyStoredChartFile(UPLOAD)).status).toBe("refused");
    expect(sentCommands()).toEqual(["HeadObjectCommand"]);
  });
});
