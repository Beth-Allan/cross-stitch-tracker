/**
 * On preview deployments, reads and writes land in different buckets — real
 * images are readable, every write goes to a scratch bucket. These tests pin the
 * direction of each R2 call in image-storage, which is what makes a preview unable
 * to modify or delete one of Beth's real files.
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { createMockPrisma, assertSuccess } from "@/__tests__/mocks";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn().mockResolvedValue({ user: { id: "user-1", name: "Test", email: "test@test.com" } }),
}));

const mockPrisma = createMockPrisma();
vi.mock("@/lib/db", () => ({ prisma: mockPrisma }));

const readSend = vi.fn();
const writeSend = vi.fn();
const readClient = { send: readSend };
const writeClient = { send: writeSend };
const mockGetReadTarget = vi.fn();
const mockGetWriteTarget = vi.fn();
vi.mock("@/lib/r2", () => ({
  getReadTarget: (...args: unknown[]) => mockGetReadTarget(...args),
  getWriteTarget: (...args: unknown[]) => mockGetWriteTarget(...args),
}));

const mockToBuffer = vi.fn();
const mockWebp = vi.fn();
const mockResize = vi.fn();
const mockMetadata = vi.fn();
const mockSharp = vi.fn();
vi.mock("sharp", () => ({ default: mockSharp }));

vi.mock("nanoid", () => ({ nanoid: () => "test-nano-id" }));

function bucketsOf(sendMock: typeof readSend): string[] {
  return sendMock.mock.calls.map((call) => call[0].input.Bucket);
}

describe("image-storage with a scratch write bucket", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    readSend.mockReset();
    writeSend.mockReset();
    readSend.mockResolvedValue({});
    writeSend.mockResolvedValue({});
    mockGetReadTarget.mockResolvedValue({ client: readClient, bucket: "real-bucket" });
    mockGetWriteTarget.mockReturnValue({ client: writeClient, bucket: "scratch-bucket" });
    mockSharp.mockReturnValue({ resize: mockResize, metadata: mockMetadata });
    mockResize.mockReturnValue({ webp: mockWebp });
    mockWebp.mockReturnValue({ toBuffer: mockToBuffer });
    mockToBuffer.mockResolvedValue(Buffer.from("processed-image-data"));
    mockMetadata.mockResolvedValue({ format: "jpeg", width: 800, height: 600 });
    mockPrisma.chart.findUnique.mockResolvedValue({
      id: "chart-1",
      coverImageUrl: "covers/chart-1/opt-abc.webp",
      project: { userId: "user-1" },
    });
  });

  it("deletes only from the scratch bucket, so a real file cannot be removed", async () => {
    const { deleteFile } = await import("./image-storage");

    const result = await deleteFile("covers/chart-1/opt-abc.webp");

    assertSuccess(result);
    expect(bucketsOf(writeSend)).toEqual(["scratch-bucket"]);
    expect(readSend).not.toHaveBeenCalled();
  });

  it("reads the raw image from its own bucket and stores both derivatives in scratch", async () => {
    const { processAndStoreImage } = await import("./image-storage");
    mockPrisma.chart.findUnique.mockResolvedValue({
      id: "chart-1",
      coverImageUrl: "covers/chart-1/raw-abc.jpg",
      project: { userId: "user-1" },
    });
    readSend.mockResolvedValue({ Body: [new Uint8Array([1, 2, 3])] });

    const result = await processAndStoreImage("chart-1", "covers/chart-1/raw-abc.jpg", "covers");

    assertSuccess(result);
    expect(mockGetReadTarget).toHaveBeenCalledWith("covers/chart-1/raw-abc.jpg");
    expect(bucketsOf(readSend)).toEqual(["real-bucket"]);
    expect(bucketsOf(writeSend)).toEqual(["scratch-bucket", "scratch-bucket"]);
  });
});
