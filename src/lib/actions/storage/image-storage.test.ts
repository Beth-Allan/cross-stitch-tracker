import { describe, expect, it, vi, beforeEach } from "vitest";
import { createMockPrisma, assertSuccess, assertFailure } from "@/__tests__/mocks";
import { MAX_FILE_SIZE } from "@/lib/validations/upload";

// Mock auth to return authenticated session
vi.mock("@/lib/auth", () => ({
  auth: vi.fn().mockResolvedValue({ user: { id: "user-1", name: "Test", email: "test@test.com" } }),
}));

const mockPrisma = createMockPrisma();
vi.mock("@/lib/db", () => ({
  prisma: mockPrisma,
}));

const mockSend = vi.fn();
const mockGetR2Client = vi.fn();
// `isNotFound` keeps its real implementation: it is the pure predicate that
// decides whether a read failure is "the object is gone" or "storage is broken",
// and a stubbed one would make this file agree with itself instead of with R2.
vi.mock("@/lib/r2", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/r2")>()),
  getReadTarget: async () => ({ client: mockGetR2Client(), bucket: "test-bucket" }),
  getWriteTarget: () => ({ client: mockGetR2Client(), bucket: "test-bucket" }),
}));

const mockToBuffer = vi.fn().mockResolvedValue(Buffer.from("processed-image-data"));
const mockWebp = vi.fn().mockReturnValue({ toBuffer: mockToBuffer });
const mockResize = vi.fn().mockReturnValue({ webp: mockWebp });
const mockMetadata = vi.fn().mockResolvedValue({ format: "png", width: 800, height: 600 });
const mockSharp = vi.fn().mockReturnValue({ resize: mockResize, metadata: mockMetadata });
vi.mock("sharp", () => ({ default: mockSharp }));

vi.mock("nanoid", () => ({ nanoid: () => "test-nano-id" }));

type SentCommand = { name: string; Bucket: string; Key: string };

/** Every S3 command the action issued, by type and by the object it addressed. */
function sentCommands(): SentCommand[] {
  return mockSend.mock.calls.map(([command]) => ({
    name: (command as { constructor: { name: string } }).constructor.name,
    Bucket: (command as { input: { Bucket: string } }).input.Bucket,
    Key: (command as { input: { Key: string } }).input.Key,
  }));
}

function imageResponse(body = "fake-image-data") {
  return {
    ContentLength: body.length,
    Body: {
      [Symbol.asyncIterator]: async function* () {
        yield Buffer.from(body);
      },
    },
  };
}

describe("image-storage failure modes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset implementation queues (clearAllMocks only clears call history, not mockOnce queues)
    mockSend.mockReset();
    mockSharp.mockReset();
    mockResize.mockReset();
    mockWebp.mockReset();
    mockToBuffer.mockReset();
    mockMetadata.mockReset();
    // Restore default implementations
    mockGetR2Client.mockReturnValue({ send: mockSend });
    mockSend.mockResolvedValue({});
    mockSharp.mockReturnValue({ resize: mockResize, metadata: mockMetadata });
    mockMetadata.mockResolvedValue({ format: "png", width: 800, height: 600 });
    mockResize.mockReturnValue({ webp: mockWebp });
    mockWebp.mockReturnValue({ toBuffer: mockToBuffer });
    mockToBuffer.mockResolvedValue(Buffer.from("processed-image-data"));
    mockPrisma.chart.findUnique.mockResolvedValue({
      id: "chart-1",
      coverImageUrl: "covers/chart-1/raw.png",
      project: { userId: "user-1" },
    });
  });

  describe("processAndStoreImage", () => {
    it("produces optimized and thumbnail WebP, uploads both to R2, returns keys without deleting raw", async () => {
      const { processAndStoreImage } = await import("./image-storage");
      const mockBody = {
        [Symbol.asyncIterator]: async function* () {
          yield Buffer.from("fake-image-data");
        },
      };
      mockSend
        .mockResolvedValueOnce({ Body: mockBody }) // GetObjectCommand
        .mockResolvedValueOnce({}) // PutObjectCommand (optimized)
        .mockResolvedValueOnce({}); // PutObjectCommand (thumbnail)

      const result = await processAndStoreImage("chart-1", "covers/chart-1/raw.png", "covers");

      assertSuccess(result);
      expect(result.optimizedKey).toContain(".webp");
      expect(result.optimizedKey).toContain("opt-");
      expect(result.thumbnailKey).toContain(".webp");
      expect(result.thumbnailKey).toContain("thumb-");
      // 3 R2 calls: 1 get + 2 puts (no delete — caller's responsibility)
      expect(mockSend).toHaveBeenCalledTimes(3);
    });

    it("calls sharp with correct resize params for optimized version (1200px width)", async () => {
      const { processAndStoreImage } = await import("./image-storage");
      const mockBody = {
        [Symbol.asyncIterator]: async function* () {
          yield Buffer.from("fake-image-data");
        },
      };
      mockSend
        .mockResolvedValueOnce({ Body: mockBody })
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({});

      await processAndStoreImage("chart-1", "covers/chart-1/raw.png", "covers");

      // First sharp call: optimized (1200, null, { withoutEnlargement: true })
      expect(mockResize).toHaveBeenCalledWith(1200, null, { withoutEnlargement: true });
      // Second sharp call: thumbnail (400, 400, { fit: "cover", withoutEnlargement: true })
      expect(mockResize).toHaveBeenCalledWith(400, 400, { fit: "cover", withoutEnlargement: true });
      // Both should call webp with quality 80
      expect(mockWebp).toHaveBeenCalledWith({ quality: 80 });
    });

    it("returns error when R2 GetObject fails (original not found)", async () => {
      const { processAndStoreImage } = await import("./image-storage");
      mockPrisma.chart.findUnique.mockResolvedValueOnce({
        id: "chart-1",
        coverImageUrl: "covers/chart-1/missing.png",
        project: { userId: "user-1" },
      });
      mockSend.mockRejectedValueOnce(Object.assign(new Error("gone"), { name: "NoSuchKey" }));

      const result = await processAndStoreImage("chart-1", "covers/chart-1/missing.png", "covers");

      assertFailure(result);
      expect(result.error).toBe("Original image not found in storage");
    });

    it("names the missing object when R2 answers 404, rather than reporting a generic failure", async () => {
      const { processAndStoreImage } = await import("./image-storage");
      mockPrisma.chart.findUnique.mockResolvedValueOnce({
        id: "chart-1",
        coverImageUrl: "covers/chart-1/missing.png",
        project: { userId: "user-1" },
      });
      mockSend.mockRejectedValueOnce(
        Object.assign(new Error("The specified key does not exist."), {
          name: "NoSuchKey",
          $metadata: { httpStatusCode: 404 },
        }),
      );

      const result = await processAndStoreImage("chart-1", "covers/chart-1/missing.png", "covers");

      assertFailure(result);
      expect(result.error).toBe("Original image not found in storage");
    });

    it("returns error when response.Body is null", async () => {
      const { processAndStoreImage } = await import("./image-storage");
      mockSend.mockResolvedValueOnce({ Body: null });

      const result = await processAndStoreImage("chart-1", "covers/chart-1/raw.png", "covers");

      assertFailure(result);
      expect(result.error).toBe("Original image not found in storage");
    });

    it("returns error when Sharp processing throws and does NOT delete original", async () => {
      const { processAndStoreImage } = await import("./image-storage");
      const mockBody = {
        [Symbol.asyncIterator]: async function* () {
          yield Buffer.from("fake-image-data");
        },
      };
      mockSend.mockResolvedValueOnce({ Body: mockBody }); // GetObjectCommand succeeds
      // Past the format check, so it is the resizing that fails
      mockToBuffer.mockRejectedValueOnce(new Error("Sharp decode error: unsupported format"));

      const result = await processAndStoreImage("chart-1", "covers/chart-1/raw.png", "covers");

      assertFailure(result);
      expect(result.error).toBe("That file is not a PNG, JPEG or WebP image");
      expect(mockToBuffer).toHaveBeenCalled();
      // Only 1 R2 call (get), no delete since processing failed
      expect(mockSend).toHaveBeenCalledTimes(1);
    });

    it("does not delete raw original (caller responsibility)", async () => {
      const { processAndStoreImage } = await import("./image-storage");
      const mockBody = {
        [Symbol.asyncIterator]: async function* () {
          yield Buffer.from("fake-image-data");
        },
      };
      mockSend
        .mockResolvedValueOnce({ Body: mockBody })
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({});

      await processAndStoreImage("chart-1", "covers/chart-1/raw.png", "covers");

      // Get + 2 Puts = 3. A Delete would make it 4.
      expect(mockSend).toHaveBeenCalledTimes(3);
    });
  });

  describe("deleteFile", () => {
    it("returns error when R2 send fails", async () => {
      const { deleteFile } = await import("./image-storage");
      mockSend.mockRejectedValueOnce(new Error("R2 send failed"));

      const result = await deleteFile("files/chart-1/abc-pattern.pdf");

      expect(result).toEqual({ success: false, error: "Failed to delete file" });
    });
  });
});

describe("image-storage object key discipline", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSend.mockReset();
    mockGetR2Client.mockReturnValue({ send: mockSend });
    mockSend.mockResolvedValue({});
  });

  it("deleteFile refuses a key outside the app's namespace", async () => {
    const { deleteFile } = await import("./image-storage");

    const result = await deleteFile("../../some-other-bucket-object");

    assertFailure(result);
    expect(result.error).toBe("Invalid storage key");
    expect(mockSend).not.toHaveBeenCalled();
  });

  it("deleteFile targets exactly the bucket and key it was given", async () => {
    const { deleteFile } = await import("./image-storage");

    const result = await deleteFile("covers/chart-1/opt-abc.webp");

    assertSuccess(result);
    expect(mockSend).toHaveBeenCalledTimes(1);
    expect(sentCommands()).toEqual([
      { name: "DeleteObjectCommand", Bucket: "test-bucket", Key: "covers/chart-1/opt-abc.webp" },
    ]);
  });
});

describe("image-storage ownership scoping", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSend.mockReset();
    mockGetR2Client.mockReturnValue({ send: mockSend });
    mockSend.mockResolvedValue({});
    mockSharp.mockReturnValue({ resize: mockResize, metadata: mockMetadata });
    mockResize.mockReturnValue({ webp: mockWebp });
    mockWebp.mockReturnValue({ toBuffer: mockToBuffer });
    mockToBuffer.mockResolvedValue(Buffer.from("processed-image-data"));
    mockMetadata.mockResolvedValue({ format: "png", width: 800, height: 600 });
  });

  it("processAndStoreImage refuses a key that is not the chart's own cover", async () => {
    const { processAndStoreImage } = await import("./image-storage");
    mockPrisma.chart.findUnique.mockResolvedValue({
      id: "chart-1",
      coverImageUrl: "covers/chart-1/abc-raw.png",
      project: { userId: "user-1" },
    });

    const result = await processAndStoreImage(
      "chart-1",
      "covers/chart-2/abc-someone-elses.png",
      "covers",
    );

    assertFailure(result);
    expect(result.error).toBe("Cover image not found for this chart");
    expect(mockSend).not.toHaveBeenCalled();
  });

  it("processAndStoreImage refuses a key that is not the session's own photo", async () => {
    const { processAndStoreImage } = await import("./image-storage");
    mockPrisma.stitchSession.findUnique.mockResolvedValue({
      id: "session-1",
      photoKey: "sessions/project-1/abc-raw.png",
      project: { userId: "user-1" },
    });

    const result = await processAndStoreImage(
      "session-1",
      "sessions/project-2/abc-someone-elses.png",
      "sessions",
    );

    assertFailure(result);
    expect(result.error).toBe("Photo not found for this session");
    expect(mockSend).not.toHaveBeenCalled();
  });

  it.each([
    [
      "a part the caller does not own",
      "parts/part-1/abc-raw.png",
      "someone-else",
      "Part not found",
    ],
    [
      "an upload filed under another part",
      "parts/part-2/abc-raw.png",
      "user-1",
      "That picture doesn't belong to this part. Choose it again.",
    ],
    [
      "the picture the part already has",
      "parts/part-1/opt-saved.webp",
      "user-1",
      "That picture doesn't belong to this part. Choose it again.",
    ],
  ])("processAndStoreImage refuses %s", async (_, key, userId, error) => {
    const { processAndStoreImage } = await import("./image-storage");
    mockPrisma.projectPart.findUnique.mockResolvedValue({
      pictureKey: "parts/part-1/opt-saved.webp",
      thumbnailKey: "parts/part-1/thumb-saved.webp",
      project: { userId },
    });

    const result = await processAndStoreImage("part-1", key, "parts");

    assertFailure(result);
    expect(result.error).toBe(error);
    expect(mockSend).not.toHaveBeenCalled();
  });

  it("processAndStoreImage refuses a key from a different category", async () => {
    const { processAndStoreImage } = await import("./image-storage");

    const result = await processAndStoreImage("chart-1", "files/chart-1/abc-raw.png", "covers");

    assertFailure(result);
    expect(result.error).toBe("Invalid storage key");
    expect(mockSend).not.toHaveBeenCalled();
  });

  it("processAndStoreImage refuses a chart the caller does not own", async () => {
    const { processAndStoreImage } = await import("./image-storage");
    mockPrisma.chart.findUnique.mockResolvedValue({
      id: "chart-1",
      coverImageUrl: "covers/chart-1/abc-raw.png",
      project: { userId: "someone-else" },
    });

    const result = await processAndStoreImage("chart-1", "covers/chart-1/abc-raw.png", "covers");

    assertFailure(result);
    expect(result.error).toBe("Chart not found");
    expect(mockSend).not.toHaveBeenCalled();
  });

  it("processAndStoreImage refuses a session the caller does not own", async () => {
    const { processAndStoreImage } = await import("./image-storage");
    mockPrisma.stitchSession.findUnique.mockResolvedValue({
      id: "session-1",
      photoKey: "sessions/project-1/abc-raw.png",
      project: { userId: "someone-else" },
    });

    const result = await processAndStoreImage(
      "session-1",
      "sessions/project-1/abc-raw.png",
      "sessions",
    );

    assertFailure(result);
    expect(result.error).toBe("Session not found");
    expect(mockSend).not.toHaveBeenCalled();
  });

  it("processAndStoreImage reads the raw key and writes the derivative under the entity", async () => {
    const { processAndStoreImage } = await import("./image-storage");
    mockPrisma.stitchSession.findUnique.mockResolvedValue({
      id: "session-1",
      photoKey: "sessions/project-1/abc-raw.png",
      project: { userId: "user-1" },
    });
    mockSend.mockResolvedValueOnce(imageResponse());

    const result = await processAndStoreImage(
      "session-1",
      "sessions/project-1/abc-raw.png",
      "sessions",
    );

    assertSuccess(result);
    // A session records one key, so one derivative is written. The thumbnail this
    // used to produce alongside it was an orphan from the moment it was stored.
    expect(sentCommands()).toEqual([
      { name: "GetObjectCommand", Bucket: "test-bucket", Key: "sessions/project-1/abc-raw.png" },
      {
        name: "PutObjectCommand",
        Bucket: "test-bucket",
        Key: "sessions/session-1/opt-test-nano-id.webp",
      },
    ]);
    expect(result.thumbnailKey).toBeNull();
  });

  it("processAndStoreImage writes both derivatives for a cover, which records both", async () => {
    const { processAndStoreImage } = await import("./image-storage");
    mockPrisma.chart.findUnique.mockResolvedValue({
      id: "chart-1",
      coverImageUrl: "covers/chart-1/abc-raw.png",
      project: { userId: "user-1" },
    });
    mockSend.mockResolvedValueOnce(imageResponse());

    const result = await processAndStoreImage("chart-1", "covers/chart-1/abc-raw.png", "covers");

    assertSuccess(result);
    expect(sentCommands().map((command) => command.Key)).toEqual([
      "covers/chart-1/abc-raw.png",
      "covers/chart-1/opt-test-nano-id.webp",
      "covers/chart-1/thumb-test-nano-id.webp",
    ]);
    expect(result.thumbnailKey).toBe("covers/chart-1/thumb-test-nano-id.webp");
  });
});

describe("image-storage size and format enforcement", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSend.mockReset();
    mockGetR2Client.mockReturnValue({ send: mockSend });
    mockSend.mockResolvedValue({});
    mockSharp.mockReturnValue({ resize: mockResize, metadata: mockMetadata });
    mockResize.mockReturnValue({ webp: mockWebp });
    mockWebp.mockReturnValue({ toBuffer: mockToBuffer });
    mockToBuffer.mockResolvedValue(Buffer.from("processed-image-data"));
    mockMetadata.mockResolvedValue({ format: "png", width: 800, height: 600 });
    mockPrisma.chart.findUnique.mockResolvedValue({
      id: "chart-1",
      coverImageUrl: "covers/chart-1/abc-raw.png",
      project: { userId: "user-1" },
    });
  });

  it("refuses an object whose declared length exceeds the cap, before reading its bytes", async () => {
    const { processAndStoreImage } = await import("./image-storage");
    let bodyRead = false;
    const destroy = vi.fn();
    mockSend.mockResolvedValueOnce({
      ContentLength: MAX_FILE_SIZE + 1,
      Body: {
        destroy,
        [Symbol.asyncIterator]: async function* () {
          bodyRead = true;
          yield Buffer.from("fake-image-data");
        },
      },
    });

    const result = await processAndStoreImage("chart-1", "covers/chart-1/abc-raw.png", "covers");

    assertFailure(result);
    expect(bodyRead).toBe(false);
    expect(mockSharp).not.toHaveBeenCalled();
    // Refusing without consuming the stream would hold the socket until it timed out.
    expect(destroy).toHaveBeenCalled();
  });

  it("stops reading when the bytes exceed the cap even if the declared length was a lie", async () => {
    const { processAndStoreImage } = await import("./image-storage");
    let chunksYielded = 0;
    mockSend.mockResolvedValueOnce({
      ContentLength: 1024,
      Body: {
        [Symbol.asyncIterator]: async function* () {
          // Bounded so a missing cap fails the assertion instead of hanging the suite.
          for (let i = 0; i < MAX_FILE_SIZE / (1024 * 1024) + 10; i += 1) {
            chunksYielded += 1;
            yield Buffer.alloc(1024 * 1024);
          }
        },
      },
    });

    const result = await processAndStoreImage("chart-1", "covers/chart-1/abc-raw.png", "covers");

    assertFailure(result);
    expect(chunksYielded).toBeLessThanOrEqual(MAX_FILE_SIZE / (1024 * 1024) + 1);
    expect(mockSharp).not.toHaveBeenCalled();
  });

  it("refuses bytes that do not decode as an allowed image format", async () => {
    const { processAndStoreImage } = await import("./image-storage");
    mockSend.mockResolvedValueOnce(imageResponse());
    mockMetadata.mockResolvedValue({ format: "gif", width: 800, height: 600 });

    const result = await processAndStoreImage("chart-1", "covers/chart-1/abc-raw.png", "covers");

    assertFailure(result);
    const puts = sentCommands().filter((command) => command.name === "PutObjectCommand");
    expect(puts).toEqual([]);
  });

  it("accepts bytes that decode as an allowed image format", async () => {
    const { processAndStoreImage } = await import("./image-storage");
    mockSend.mockResolvedValueOnce(imageResponse());
    mockMetadata.mockResolvedValue({ format: "jpeg", width: 800, height: 600 });

    const result = await processAndStoreImage("chart-1", "covers/chart-1/abc-raw.png", "covers");

    assertSuccess(result);
  });
});
