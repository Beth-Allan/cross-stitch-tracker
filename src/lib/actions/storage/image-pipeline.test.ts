/**
 * The image pipeline end to end: real decoding, over a bucket and a chart table that keep what
 * they are given. What these tests ask is what is left behind afterwards (which picture the chart
 * names, which objects are still stored), and a stubbed pipeline or decoder cannot answer that.
 */
import type { DeleteObjectsCommandInput } from "@aws-sdk/client-s3";
import sharp from "sharp";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { assertFailure, assertSuccess, createMockPrisma } from "@/__tests__/mocks";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn().mockResolvedValue({ user: { id: "user-1", name: "Test", email: "test@test.com" } }),
}));

const mockPrisma = createMockPrisma();
vi.mock("@/lib/db", () => ({ prisma: mockPrisma }));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));

const bucket = vi.hoisted(() => ({
  objects: new Map<string, Uint8Array>(),
  afterDownload: () => {},
  uploadFault: (_key: string): "refused" | "stored, then timed out" | null => null,
}));

vi.mock("@aws-sdk/client-s3", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@aws-sdk/client-s3")>();
  return {
    ...actual,
    S3Client: class {
      async send(command: unknown) {
        if (command instanceof actual.GetObjectCommand) {
          const body = bucket.objects.get(command.input.Key!);
          if (!body) throw Object.assign(new Error("gone"), { name: "NoSuchKey" });
          bucket.afterDownload();
          return { Body: [body] };
        }
        if (command instanceof actual.PutObjectCommand) {
          const key = command.input.Key!;
          const fault = bucket.uploadFault(key);
          if (fault !== "refused") bucket.objects.set(key, command.input.Body as Uint8Array);
          if (fault) throw new Error(fault);
          return {};
        }
        if (command instanceof actual.DeleteObjectsCommand) {
          const { Delete } = command.input as DeleteObjectsCommandInput;
          for (const { Key } of Delete!.Objects!) bucket.objects.delete(Key!);
          return {};
        }
        throw new Error("a command this bucket does not answer");
      }
    },
  };
});

const RAW_KEY = "covers/unsaved/abc-phone-photo.jpg";

type ChartRow = { id: string; coverImageUrl: string | null; coverThumbnailUrl: string | null };
const charts = new Map<string, ChartRow>();

function addChart(id: string, coverImageUrl: string, picture: Uint8Array) {
  charts.set(id, { id, coverImageUrl, coverThumbnailUrl: null });
  bucket.objects.set(coverImageUrl, picture);
}

let photo: Buffer;

beforeAll(async () => {
  photo = await sharp({
    create: {
      width: 600,
      height: 600,
      channels: 3,
      background: "white",
      noise: { type: "gaussian", mean: 128, sigma: 40 },
    },
  })
    .jpeg()
    .toBuffer();
});

beforeEach(() => {
  vi.clearAllMocks();
  charts.clear();
  bucket.objects.clear();
  bucket.afterDownload = () => {};
  bucket.uploadFault = () => null;
  vi.spyOn(console, "error").mockImplementation(() => {});

  vi.stubEnv("R2_ACCOUNT_ID", "account-1");
  vi.stubEnv("R2_ACCESS_KEY_ID", "read-key");
  vi.stubEnv("R2_SECRET_ACCESS_KEY", "read-secret");
  vi.stubEnv("R2_BUCKET_NAME", "real-bucket");
  vi.stubEnv("R2_SCRATCH_BUCKET_NAME", "");

  mockPrisma.chart.findMany.mockResolvedValue([]);
  mockPrisma.chart.findUnique.mockImplementation(async ({ where }: { where: { id: string } }) => {
    const row = charts.get(where.id);
    return row ? { ...row, project: { userId: "user-1" } } : null;
  });
  // As the database does it: every column in `where` has to match, or nothing is written.
  mockPrisma.chart.update.mockImplementation(
    async ({ where, data }: { where: Partial<ChartRow>; data: Partial<ChartRow> }) => {
      const row = charts.get(where.id!);
      const matches =
        row && Object.entries(where).every(([column, value]) => row[column as "id"] === value);
      if (!matches) throw Object.assign(new Error("No record found"), { code: "P2025" });
      return Object.assign(row, data);
    },
  );
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("a cover replaced while the old one is being shrunk", () => {
  const NEW_COVER = "covers/chart-1/opt-replacement.webp";
  const NEW_THUMBNAIL = "covers/chart-1/thumb-replacement.webp";

  /** What a save in another tab does: the chart names the new pair, and the old original goes. */
  function replaceCover() {
    bucket.objects.set(NEW_COVER, photo);
    bucket.objects.set(NEW_THUMBNAIL, photo);
    charts.set("chart-1", {
      id: "chart-1",
      coverImageUrl: NEW_COVER,
      coverThumbnailUrl: NEW_THUMBNAIL,
    });
    bucket.objects.delete(RAW_KEY);
  }

  it("keeps the new picture, and the old one's copies are not left in storage", async () => {
    addChart("chart-1", RAW_KEY, photo);
    bucket.afterDownload = replaceCover;
    const { optimizeExistingCover } = await import("./cover-backfill-actions");

    await optimizeExistingCover("chart-1");

    expect(charts.get("chart-1")).toEqual({
      id: "chart-1",
      coverImageUrl: NEW_COVER,
      coverThumbnailUrl: NEW_THUMBNAIL,
    });
    expect([...bucket.objects.keys()]).toEqual([NEW_COVER, NEW_THUMBNAIL]);
  });

  it("counts as a chart with nothing left to do, not as a failure", async () => {
    addChart("chart-1", RAW_KEY, photo);
    bucket.afterDownload = replaceCover;
    const { optimizeExistingCover } = await import("./cover-backfill-actions");
    const { revalidateTag } = await import("next/cache");

    const result = await optimizeExistingCover("chart-1");

    expect(result).toEqual({ success: true, status: "skipped" });
    expect(vi.mocked(revalidateTag)).not.toHaveBeenCalled();
  });

  it("counts the same when the cover was replaced before the shrinking began", async () => {
    addChart("chart-1", RAW_KEY, photo);
    // The backfill's own look at the chart, then the pipeline's, with the save in between.
    mockPrisma.chart.findUnique.mockImplementationOnce(async () => {
      const seen = { ...charts.get("chart-1")!, project: { userId: "user-1" } };
      replaceCover();
      return seen;
    });
    const { optimizeExistingCover } = await import("./cover-backfill-actions");

    await expect(optimizeExistingCover("chart-1")).resolves.toEqual({
      success: true,
      status: "skipped",
    });
    expect([...bucket.objects.keys()]).toEqual([NEW_COVER, NEW_THUMBNAIL]);
  });
});

describe("covers that cannot be decoded", () => {
  it.each([
    ["is not a picture at all", () => Buffer.from("not a picture")],
    ["is empty", () => Buffer.alloc(0)],
    ["was cut short partway through", () => photo.subarray(0, photo.length / 2)],
  ])("lays it at the chart's door, five in a row, when the file %s", async (_, damaged) => {
    const { optimizeExistingCover } = await import("./cover-backfill-actions");

    for (const id of ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"]) {
      const key = `covers/unsaved/${id}.jpg`;
      addChart(id, key, damaged());

      // "unknown" is what the Settings card counts towards stopping the run.
      await expect(optimizeExistingCover(id)).resolves.toEqual({
        success: false,
        error: "its photo is not a picture this app can read",
        cause: "chart",
      });
      expect(charts.get(id)?.coverImageUrl).toBe(key);
      expect(bucket.objects.has(key)).toBe(true);
    }
  });
});

describe("a copy that could not be stored", () => {
  it.each([
    ["thumbnail is refused", "/thumb-", "refused"],
    ["large copy is refused", "/opt-", "refused"],
    ["thumbnail is stored but the answer never comes", "/thumb-", "stored, then timed out"],
  ] as const)("leaves only the original when the %s", async (_, failing, fault) => {
    addChart("chart-1", RAW_KEY, photo);
    bucket.uploadFault = (key) => (key.includes(failing) ? fault : null);
    const { optimizeExistingCover } = await import("./cover-backfill-actions");

    const result = await optimizeExistingCover("chart-1");

    assertFailure(result);
    expect(result.cause).toBe("unknown");
    expect([...bucket.objects.keys()]).toEqual([RAW_KEY]);
    expect(charts.get("chart-1")?.coverImageUrl).toBe(RAW_KEY);
  });

  it("logs the keys it removed, since a late upload could still land under one", async () => {
    addChart("chart-1", RAW_KEY, photo);
    const stored: string[] = [];
    bucket.uploadFault = (key) => {
      stored.push(key);
      return "refused";
    };
    const { optimizeExistingCover } = await import("./cover-backfill-actions");

    await optimizeExistingCover("chart-1");

    expect(stored).toHaveLength(2);
    expect(vi.mocked(console.error)).toHaveBeenCalledWith(expect.any(String), stored);
  });

  it("leaves only the original of a session photo", async () => {
    const photoKey = "sessions/project-1/abc-raw.jpg";
    bucket.objects.set(photoKey, photo);
    mockPrisma.stitchSession.findUnique.mockResolvedValue({
      id: "session-1",
      photoKey,
      project: { userId: "user-1" },
    });
    bucket.uploadFault = () => "stored, then timed out";
    const { processAndStoreImage } = await import("./image-storage");

    assertFailure(await processAndStoreImage("session-1", photoKey, "sessions"));

    expect([...bucket.objects.keys()]).toEqual([photoKey]);
  });
});

it("a healthy cover ends as the pair the chart names and nothing else", async () => {
  addChart("chart-1", RAW_KEY, photo);
  const { optimizeExistingCover } = await import("./cover-backfill-actions");

  const result = await optimizeExistingCover("chart-1");

  assertSuccess(result);
  expect(result.status).toBe("converted");
  const row = charts.get("chart-1")!;
  expect(row.coverImageUrl).toMatch(/^covers\/chart-1\/opt-/);
  expect([...bucket.objects.keys()]).toEqual([row.coverImageUrl, row.coverThumbnailUrl]);
});
