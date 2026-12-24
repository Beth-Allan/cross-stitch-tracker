import { describe, expect, it, vi, beforeEach } from "vitest";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { assertSuccess, assertFailure, unvalidatedPayload } from "@/__tests__/mocks";
import {
  MAX_FILE_SIZE,
  ACCEPTED_CHART_FILE_LABEL,
  ALLOWED_CHART_FILE_TYPES,
  ALLOWED_CHART_FILE_EXTENSIONS,
  ALLOWED_IMAGE_TYPES,
  resolveChartFileContentType,
  uploadRequestSchema,
  type UploadRequestInput,
} from "@/lib/validations/upload";

// Mock auth to return authenticated session
vi.mock("@/lib/auth", () => ({
  auth: vi.fn().mockResolvedValue({ user: { id: "user-1", name: "Test", email: "test@test.com" } }),
}));

const mockSend = vi.fn();
const mockGetR2Client = vi.fn();
vi.mock("@/lib/r2", () => ({
  getReadTarget: async () => ({ client: mockGetR2Client(), bucket: "test-bucket" }),
  getWriteTarget: () => ({ client: mockGetR2Client(), bucket: "test-bucket" }),
}));

vi.mock("@aws-sdk/s3-request-presigner", () => ({
  getSignedUrl: vi.fn().mockResolvedValue("https://presigned.example.com/test"),
}));

vi.mock("nanoid", () => ({ nanoid: () => "test-nano-id" }));

function presignedKeys(): string[] {
  return vi
    .mocked(getSignedUrl)
    .mock.calls.map((call) => (call[1] as unknown as { input: { Key: string } }).input.Key);
}

describe("upload-actions failure modes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // clearAllMocks clears the calls but not the mockOnce queue
    mockSend.mockReset();
    mockGetR2Client.mockReturnValue({ send: mockSend });
    mockSend.mockResolvedValue({});
  });

  describe("getPresignedUploadUrl", () => {
    it("returns error for invalid image type on covers category", async () => {
      const { getPresignedUploadUrl } = await import("./upload-actions");

      const result = await getPresignedUploadUrl({
        fileName: "test.exe",
        contentType: "application/x-msdownload",
        fileSize: 1024,
        category: "covers",
        projectId: "p1",
      });

      assertFailure(result);
      expect(result.error).toContain("Invalid image type");
    });

    it("returns error for invalid image type on sessions category", async () => {
      const { getPresignedUploadUrl } = await import("./upload-actions");

      const result = await getPresignedUploadUrl({
        fileName: "document.pdf",
        contentType: "application/pdf",
        fileSize: 1024,
        category: "sessions",
        projectId: "p1",
      });

      assertFailure(result);
      expect(result.error).toContain("Invalid image type");
    });

    it("returns error for invalid file type on files category", async () => {
      const { getPresignedUploadUrl } = await import("./upload-actions");

      const result = await getPresignedUploadUrl({
        fileName: "test.exe",
        contentType: "application/x-msdownload",
        fileSize: 1024,
        category: "files",
        projectId: "p1",
      });

      assertFailure(result);
      expect(result.error).toBe(`Unsupported file type. Accepted: ${ACCEPTED_CHART_FILE_LABEL}`);
    });

    it("returns error when R2 is not configured", async () => {
      const { getPresignedUploadUrl } = await import("./upload-actions");
      mockGetR2Client.mockImplementation(() => {
        throw new Error("R2 environment variables not configured");
      });

      const result = await getPresignedUploadUrl({
        fileName: "photo.png",
        contentType: "image/png",
        fileSize: 1024,
        category: "covers",
        projectId: "p1",
      });

      assertFailure(result);
      expect(result.error).toContain("not configured");
    });

    it("returns validation-specific message on Zod validation failure (not 'storage not configured')", async () => {
      const { getPresignedUploadUrl } = await import("./upload-actions");

      // The payload the action's own type forbids — which is exactly what a
      // hand-made POST can send, and what the runtime `.parse()` is there for.
      const result = await getPresignedUploadUrl(unvalidatedPayload<UploadRequestInput>({}));

      assertFailure(result);
      // The first missing field's own message, not one of the action's catch-all ones
      expect(result.error).toMatch(/expected string/i);
    });

    it("returns generic error and logs console.error on unexpected R2 error", async () => {
      const { getPresignedUploadUrl } = await import("./upload-actions");
      const { getSignedUrl } = await import("@aws-sdk/s3-request-presigner");
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      vi.mocked(getSignedUrl).mockRejectedValueOnce(new Error("Unexpected S3 timeout"));

      const result = await getPresignedUploadUrl({
        fileName: "photo.png",
        contentType: "image/png",
        fileSize: 1024,
        category: "covers",
        projectId: "p1",
      });

      assertFailure(result);
      expect(result.error).not.toContain("not configured");
      expect(result.error).toBe("Failed to generate upload URL");
      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });

  describe("getPresignedDownloadUrl", () => {
    it("returns 'not configured' error when R2 is not configured", async () => {
      const { getPresignedDownloadUrl } = await import("./upload-actions");
      mockGetR2Client.mockImplementation(() => {
        throw new Error("R2 environment variables not configured");
      });

      const result = await getPresignedDownloadUrl("files/chart-1/abc-pattern.pdf");

      assertFailure(result);
      expect(result.error).toContain("not configured");
    });

    it("returns generic error and logs on unexpected R2 error", async () => {
      const { getPresignedDownloadUrl } = await import("./upload-actions");
      const { getSignedUrl } = await import("@aws-sdk/s3-request-presigner");
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      vi.mocked(getSignedUrl).mockRejectedValueOnce(new Error("Unexpected timeout"));

      const result = await getPresignedDownloadUrl("files/chart-1/abc-pattern.pdf");

      assertFailure(result);
      expect(result.error).not.toContain("not configured");
      expect(result.error).toBe("Failed to generate download URL");
      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });

  describe("getPresignedImageUrls", () => {
    it("returns empty record for empty array", async () => {
      const { getPresignedImageUrls } = await import("./upload-actions");

      const result = await getPresignedImageUrls([]);

      expect(result).toEqual({});
    });

    it("filters out null and undefined keys", async () => {
      const { getPresignedImageUrls } = await import("./upload-actions");
      const { getSignedUrl } = await import("@aws-sdk/s3-request-presigner");
      vi.mocked(getSignedUrl).mockResolvedValueOnce("https://presigned.example.com/key1");

      const result = await getPresignedImageUrls([
        null,
        undefined,
        "",
        "covers/chart-1/thumb-key1.webp",
      ]);

      expect(result).toEqual({
        "covers/chart-1/thumb-key1.webp": "https://presigned.example.com/key1",
      });
      // getSignedUrl should only be called once (for "key1"), not for nulls/empties
      expect(getSignedUrl).toHaveBeenCalledTimes(1);
    });

    it("returns presigned URLs for valid keys", async () => {
      const { getPresignedImageUrls } = await import("./upload-actions");
      const { getSignedUrl } = await import("@aws-sdk/s3-request-presigner");
      vi.mocked(getSignedUrl)
        .mockResolvedValueOnce("https://presigned.example.com/key1")
        .mockResolvedValueOnce("https://presigned.example.com/key2");

      const result = await getPresignedImageUrls([
        "covers/chart-1/thumb-key1.webp",
        "covers/chart-2/thumb-key2.webp",
      ]);

      expect(result).toEqual({
        "covers/chart-1/thumb-key1.webp": "https://presigned.example.com/key1",
        "covers/chart-2/thumb-key2.webp": "https://presigned.example.com/key2",
      });
    });

    it("deduplicates keys", async () => {
      const { getPresignedImageUrls } = await import("./upload-actions");
      const { getSignedUrl } = await import("@aws-sdk/s3-request-presigner");
      vi.mocked(getSignedUrl).mockResolvedValueOnce("https://presigned.example.com/key1");

      const result = await getPresignedImageUrls([
        "covers/chart-1/thumb-key1.webp",
        "covers/chart-1/thumb-key1.webp",
        "covers/chart-1/thumb-key1.webp",
      ]);

      expect(result).toEqual({
        "covers/chart-1/thumb-key1.webp": "https://presigned.example.com/key1",
      });
      expect(getSignedUrl).toHaveBeenCalledTimes(1);
    });

    // Pattern Dive asks for the most: a cover and a thumbnail for every chart, named again by its
    // other tabs, so 1,000 charts with both is the largest list allowed.
    it("signs a cover and a thumbnail for each of 1,000 charts, however often they repeat", async () => {
      const { getPresignedImageUrls } = await import("./upload-actions");
      const covers = Array.from({ length: 1000 }, (_, n) => `covers/chart-${n}/opt.webp`);
      const thumbnails = Array.from({ length: 1000 }, (_, n) => `covers/chart-${n}/thumb.webp`);

      const result = await getPresignedImageUrls([...covers, ...thumbnails, ...thumbnails]);

      expect(Object.keys(result)).toHaveLength(2000);
    });

    it("refuses a longer list whole, signing none of it", async () => {
      const { getPresignedImageUrls } = await import("./upload-actions");
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      const keys = Array.from({ length: 2001 }, (_, n) => `covers/chart-${n}/thumb.webp`);

      const result = await getPresignedImageUrls(keys);

      expect(result).toEqual({});
      expect(getSignedUrl).not.toHaveBeenCalled();
      expect(errorSpy).toHaveBeenCalledWith(
        "getPresignedImageUrls: refused a list longer than any screen sends:",
        2001,
      );
      errorSpy.mockRestore();
    });

    it("handles partial failures gracefully (returns successful results only)", async () => {
      const { getPresignedImageUrls } = await import("./upload-actions");
      const { getSignedUrl } = await import("@aws-sdk/s3-request-presigner");
      const consoleSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
      vi.mocked(getSignedUrl)
        .mockResolvedValueOnce("https://presigned.example.com/good-key")
        .mockRejectedValueOnce(new Error("S3 error for bad-key"));

      const result = await getPresignedImageUrls([
        "covers/chart-1/thumb-good.webp",
        "covers/chart-2/thumb-bad.webp",
      ]);

      expect(result).toEqual({
        "covers/chart-1/thumb-good.webp": "https://presigned.example.com/good-key",
      });
      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });

    it("returns empty record when R2 is not configured (graceful degradation)", async () => {
      const { getPresignedImageUrls } = await import("./upload-actions");
      const consoleSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
      mockGetR2Client.mockImplementation(() => {
        throw new Error("R2 environment variables not configured");
      });

      const result = await getPresignedImageUrls(["covers/chart-1/thumb-key1.webp"]);

      expect(result).toEqual({});
      consoleSpy.mockRestore();
    });
  });
});

describe("upload validation constants", () => {
  it("MAX_FILE_SIZE is 50MB", () => {
    expect(MAX_FILE_SIZE).toBe(50 * 1024 * 1024);
  });

  it("accepts 50MB file in uploadRequestSchema", () => {
    const result = uploadRequestSchema.safeParse({
      fileName: "large-pattern.pdf",
      contentType: "application/pdf",
      fileSize: 50 * 1024 * 1024,
      category: "files",
      projectId: "p1",
    });

    expect(result.success).toBe(true);
  });

  it("rejects file over 50MB", () => {
    const result = uploadRequestSchema.safeParse({
      fileName: "huge-file.pdf",
      contentType: "application/pdf",
      fileSize: 50 * 1024 * 1024 + 1,
      category: "files",
      projectId: "p1",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain("50MB");
    }
  });

  it("ALLOWED_CHART_FILE_TYPES excludes zip MIME types (CHF-003)", () => {
    expect(ALLOWED_CHART_FILE_TYPES).not.toContain("application/zip");
    expect(ALLOWED_CHART_FILE_TYPES).not.toContain("application/x-zip-compressed");
  });

  it("ALLOWED_CHART_FILE_EXTENSIONS excludes .zip (CHF-003)", () => {
    expect(ALLOWED_CHART_FILE_EXTENSIONS).not.toContain(".zip");
  });

  it("ALLOWED_IMAGE_TYPES does NOT include zip", () => {
    expect(ALLOWED_IMAGE_TYPES).not.toContain("application/zip");
    expect(ALLOWED_IMAGE_TYPES).not.toContain("application/x-zip-compressed");
  });
});

describe("upload action zip type enforcement", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSend.mockReset();
    mockGetR2Client.mockReturnValue({ send: mockSend });
    mockSend.mockResolvedValue({});
  });

  it("refuses zip content type for files category (CHF-003)", async () => {
    const { getPresignedUploadUrl } = await import("./upload-actions");

    const result = await getPresignedUploadUrl({
      fileName: "patterns.zip",
      contentType: "application/zip",
      fileSize: 1024,
      category: "files",
      projectId: "p1",
    });

    assertFailure(result);
    expect(result.error).toBe(`Unsupported file type. Accepted: ${ACCEPTED_CHART_FILE_LABEL}`);
  });

  it("rejects zip content type for covers category", async () => {
    const { getPresignedUploadUrl } = await import("./upload-actions");

    const result = await getPresignedUploadUrl({
      fileName: "patterns.zip",
      contentType: "application/zip",
      fileSize: 1024,
      category: "covers",
      projectId: "p1",
    });

    assertFailure(result);
    expect(result.error).toContain("Invalid image type");
  });

  it("rejects zip content type for sessions category", async () => {
    const { getPresignedUploadUrl } = await import("./upload-actions");

    const result = await getPresignedUploadUrl({
      fileName: "patterns.zip",
      contentType: "application/zip",
      fileSize: 1024,
      category: "sessions",
      projectId: "p1",
    });

    assertFailure(result);
    expect(result.error).toContain("Invalid image type");
  });
});

describe("the browser and the server agree about chart files", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSend.mockReset();
    mockGetR2Client.mockReturnValue({ send: mockSend });
    mockSend.mockResolvedValue({});
  });

  async function presign(fileName: string, contentType: string) {
    const { getPresignedUploadUrl } = await import("./upload-actions");
    return getPresignedUploadUrl({
      fileName,
      contentType,
      fileSize: 1024,
      category: "files",
      projectId: "chart-1",
    });
  }

  it("accepts every file the browser would accept, at the type it would send", async () => {
    for (const extension of ALLOWED_CHART_FILE_EXTENSIONS) {
      const fileName = `pattern${extension}`;
      // What the browser reports for a pattern file is not a type the server
      // knows; the shared rule is what turns it into one.
      const sent = resolveChartFileContentType(fileName, "text/xml");
      expect(sent).not.toBeNull();

      const result = await presign(fileName, sent as string);
      assertSuccess(result);
    }
  });

  it("signs a Pattern Maker file, the case that used to die at this step", async () => {
    const sent = resolveChartFileContentType("winter-robin.xsd", "text/xml") as string;
    const result = await presign("winter-robin.xsd", sent);

    assertSuccess(result);
    expect(sent).toBe("application/octet-stream");
  });

  it("refuses a type the shared rule would never have produced", async () => {
    const result = await presign("winter-robin.xsd", "text/xml");

    assertFailure(result);
    expect(result.error).toBe(`Unsupported file type. Accepted: ${ACCEPTED_CHART_FILE_LABEL}`);
  });

  it("refuses the generic type for a name that is not an accepted file", async () => {
    const result = await presign("installer.exe", "application/octet-stream");

    assertFailure(result);
    expect(result.error).toBe(`Unsupported file type. Accepted: ${ACCEPTED_CHART_FILE_LABEL}`);
  });

  it("stores nothing under a type a browser would render", async () => {
    const result = await presign("chart.pdf", "text/html");

    assertFailure(result);
  });
});

describe("upload-actions object key discipline", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSend.mockReset();
    mockGetR2Client.mockReturnValue({ send: mockSend });
    mockSend.mockResolvedValue({});
    vi.mocked(getSignedUrl).mockResolvedValue("https://presigned.example.com/test");
  });

  it("builds the object key from a sanitized filename", async () => {
    const { getPresignedUploadUrl } = await import("./upload-actions");

    const result = await getPresignedUploadUrl({
      fileName: "Winter Robin (2).png",
      contentType: "image/png",
      fileSize: 1024,
      category: "covers",
      projectId: "chart-1",
    });

    assertSuccess(result);
    expect(result.key).toBe("covers/chart-1/test-nano-id-Winter-Robin-2-.png");
  });

  it("rejects a projectId that would add a segment to the object key", async () => {
    const { getPresignedUploadUrl } = await import("./upload-actions");

    const result = await getPresignedUploadUrl({
      fileName: "cover.png",
      contentType: "image/png",
      fileSize: 1024,
      category: "covers",
      projectId: "chart-1/../files",
    });

    assertFailure(result);
    expect(vi.mocked(getSignedUrl)).not.toHaveBeenCalled();
  });

  it("getPresignedDownloadUrl refuses a malformed key", async () => {
    const { getPresignedDownloadUrl } = await import("./upload-actions");

    const result = await getPresignedDownloadUrl("covers/chart-1/nested/abc.png");

    assertFailure(result);
    expect(result.error).toBe("Invalid storage key");
    expect(vi.mocked(getSignedUrl)).not.toHaveBeenCalled();
  });

  it("getPresignedImageUrls drops malformed keys and presigns the rest", async () => {
    const { getPresignedImageUrls } = await import("./upload-actions");

    const result = await getPresignedImageUrls([
      "covers/chart-1/thumb-abc.webp",
      "not-a-key",
      "covers/chart-1/nested/deep.webp",
    ]);

    expect(Object.keys(result)).toEqual(["covers/chart-1/thumb-abc.webp"]);
    expect(presignedKeys()).toEqual(["covers/chart-1/thumb-abc.webp"]);
  });
});
