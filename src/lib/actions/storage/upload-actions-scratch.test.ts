/**
 * On preview deployments, reads and writes land in different buckets — real
 * images are readable, every write goes to a scratch bucket. These tests pin the
 * direction of each R2 call in upload-actions, which is what makes a preview unable
 * to modify or delete one of Beth's real files.
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { assertSuccess } from "@/__tests__/mocks";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn().mockResolvedValue({ user: { id: "user-1", name: "Test", email: "test@test.com" } }),
}));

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

vi.mock("@aws-sdk/s3-request-presigner", () => ({
  getSignedUrl: vi.fn().mockResolvedValue("https://presigned.example.com/test"),
}));

vi.mock("nanoid", () => ({ nanoid: () => "test-nano-id" }));

function presignedBuckets(): string[] {
  return vi.mocked(getSignedUrl).mock.calls.map((call) => {
    const command = call[1] as unknown as { input: { Bucket: string } };
    return command.input.Bucket;
  });
}

function presignedClients(): unknown[] {
  return vi.mocked(getSignedUrl).mock.calls.map((call) => call[0]);
}

describe("upload-actions with a scratch write bucket", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    readSend.mockReset();
    writeSend.mockReset();
    readSend.mockResolvedValue({});
    writeSend.mockResolvedValue({});
    mockGetReadTarget.mockResolvedValue({ client: readClient, bucket: "real-bucket" });
    mockGetWriteTarget.mockReturnValue({ client: writeClient, bucket: "scratch-bucket" });
    vi.mocked(getSignedUrl).mockResolvedValue("https://presigned.example.com/test");
  });

  it("presigns an upload against the scratch bucket and its client", async () => {
    const { getPresignedUploadUrl } = await import("./upload-actions");

    const result = await getPresignedUploadUrl({
      fileName: "cover.jpg",
      contentType: "image/jpeg",
      category: "covers",
      projectId: "chart-1",
      fileSize: 1000,
    });

    assertSuccess(result);
    expect(presignedBuckets()).toEqual(["scratch-bucket"]);
    expect(presignedClients()).toEqual([writeClient]);
  });

  it("presigns a download against the bucket the key actually lives in", async () => {
    const { getPresignedDownloadUrl } = await import("./upload-actions");

    await getPresignedDownloadUrl("covers/chart-1/opt-abc.webp");

    expect(mockGetReadTarget).toHaveBeenCalledWith("covers/chart-1/opt-abc.webp");
    expect(presignedBuckets()).toEqual(["real-bucket"]);
    expect(presignedClients()).toEqual([readClient]);
  });

  it("resolves each image key separately, so preview uploads and real images both load", async () => {
    const { getPresignedImageUrls } = await import("./upload-actions");
    mockGetReadTarget.mockImplementation(async (key: string) =>
      key === "covers/chart-2/thumb-new.webp"
        ? { client: writeClient, bucket: "scratch-bucket" }
        : { client: readClient, bucket: "real-bucket" },
    );

    await getPresignedImageUrls(["covers/chart-1/thumb-old.webp", "covers/chart-2/thumb-new.webp"]);

    expect(presignedBuckets()).toEqual(["real-bucket", "scratch-bucket"]);
  });
});
