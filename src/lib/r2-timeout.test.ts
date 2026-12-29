import { createServer, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { GetObjectCommand, HeadObjectCommand, type S3ClientConfig } from "@aws-sdk/client-s3";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { assertFailure, assertSuccess, createMockPrisma } from "@/__tests__/mocks";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn().mockResolvedValue({ user: { id: "user-1", name: "Test", email: "test@test.com" } }),
}));

const mockPrisma = createMockPrisma();
vi.mock("@/lib/db", () => ({ prisma: mockPrisma }));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));

// Every wait runs at a twentieth of its real length, so the limits under test are the ones
// `r2.ts` sets and the file still finishes in seconds.
const SPEED_UP = 20;

const storage = vi.hoisted(() => ({ address: "" }));

// The real client, pointed at a server in this process. Only its address and the length of
// its limits are changed: a limit `r2.ts` leaves out stays left out.
vi.mock("@aws-sdk/client-s3", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@aws-sdk/client-s3")>();
  return {
    ...actual,
    S3Client: class extends actual.S3Client {
      constructor(config: S3ClientConfig) {
        const limits = Object.entries(config.requestHandler ?? {}).map(([name, value]) => [
          name,
          typeof value === "number" ? value / SPEED_UP : value,
        ]);
        super({
          ...config,
          endpoint: storage.address,
          forcePathStyle: true,
          requestHandler: Object.fromEntries(limits),
        });
      }
    },
  };
});

const KEY = "covers/chart-1/opt-abc.webp";
const GAVE_UP_WITHIN_MS = 3000;

describe("when storage stops answering", () => {
  let server: Server;
  let respond: (response: ServerResponse) => void;
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    vi.clearAllMocks();
    vi.resetModules();
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    respond = () => {};
    server = createServer((request, response) => {
      request.resume();
      respond(response);
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    storage.address = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

    vi.stubEnv("R2_ACCOUNT_ID", "account-1");
    vi.stubEnv("R2_ACCESS_KEY_ID", "read-key");
    vi.stubEnv("R2_SECRET_ACCESS_KEY", "read-secret");
    vi.stubEnv("R2_BUCKET_NAME", "real-bucket");
    vi.stubEnv("R2_SCRATCH_BUCKET_NAME", "");
    vi.stubEnv("R2_SCRATCH_ACCESS_KEY_ID", "");
    vi.stubEnv("R2_SCRATCH_SECRET_ACCESS_KEY", "");
  });

  afterEach(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    vi.unstubAllEnvs();
    errorSpy.mockRestore();
  });

  /** Fails the test, rather than hanging it, when nothing gives up. */
  async function withinTheLimit<T>(work: Promise<T>): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stillWaiting = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("still waiting on storage")), GAVE_UP_WITHIN_MS);
    });
    return Promise.race([work, stillWaiting]).finally(() => clearTimeout(timer));
  }

  it("gives up on a request that is never answered", async () => {
    const { getWriteTarget } = await import("./r2");
    const { client, bucket } = getWriteTarget();

    await expect(
      withinTheLimit(client.send(new HeadObjectCommand({ Bucket: bucket, Key: KEY }))),
    ).rejects.toMatchObject({ name: "TimeoutError" });
  });

  it("gives up on a request that is only ever told to keep waiting", async () => {
    respond = (response) => {
      const stillWorking = setInterval(() => response.writeProcessing(), 1000 / SPEED_UP);
      response.on("close", () => clearInterval(stillWorking));
    };
    const { getWriteTarget } = await import("./r2");
    const { client, bucket } = getWriteTarget();

    await expect(
      withinTheLimit(client.send(new HeadObjectCommand({ Bucket: bucket, Key: KEY }))),
    ).rejects.toMatchObject({ name: "TimeoutError" });
  });

  it("gives up on a download that stops partway", async () => {
    respond = (response) => {
      response.writeHead(200, { "Content-Length": "1000" });
      response.write("the first few bytes");
    };
    const { getWriteTarget } = await import("./r2");
    const { client, bucket } = getWriteTarget();

    const { Body } = await client.send(new GetObjectCommand({ Bucket: bucket, Key: KEY }));

    await expect(withinTheLimit(Body!.transformToByteArray())).rejects.toMatchObject({
      name: "TimeoutError",
    });
  });

  it("waits for an answer that takes two seconds", async () => {
    let requests = 0;
    respond = (response) => {
      requests += 1;
      setTimeout(() => response.writeHead(200, { "Content-Length": "42" }).end(), 2000 / SPEED_UP);
    };
    const { getWriteTarget } = await import("./r2");
    const { client, bucket } = getWriteTarget();

    const head = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: KEY }));

    expect(head.ContentLength).toBe(42);
    expect(requests).toBe(1);
  });

  it("deleteChart still reports success once the rows are gone, and logs what was left behind", async () => {
    mockPrisma.chart.findUnique.mockResolvedValueOnce({
      coverImageUrl: KEY,
      coverThumbnailUrl: null,
      files: [],
      project: { userId: "user-1", sessions: [], parts: [] },
    });
    mockPrisma.chart.delete.mockResolvedValueOnce({ id: "chart-1" });
    const { deleteChart } = await import("@/lib/actions/chart-actions");

    assertSuccess(await withinTheLimit(deleteChart("chart-1")));

    expect(errorSpy).toHaveBeenCalledWith(
      "[R2] cleanup failed, every object left behind:",
      "chart chart-1",
      expect.objectContaining({ name: "TimeoutError" }),
    );
  });

  it("addChartFile records nothing and asks for another try", async () => {
    mockPrisma.chart.findUnique.mockResolvedValueOnce({
      id: "chart-1",
      project: { userId: "user-1" },
    });
    mockPrisma.chartFile.findFirst.mockResolvedValueOnce(null);
    const { addChartFile } = await import("@/lib/actions/storage/chart-file-actions");

    const result = await withinTheLimit(
      addChartFile({
        chartId: "chart-1",
        url: "files/chart-1/pattern.pdf",
        filename: "pattern.pdf",
      }),
    );

    assertFailure(result);
    expect(result.error).toBe(
      "File storage could not be reached to check that upload. Please try again in a moment.",
    );
    expect(mockPrisma.chartFile.create).not.toHaveBeenCalled();
  });

  it("optimizeCoverImage leaves the chart on the cover it already had", async () => {
    mockPrisma.chart.findUnique.mockResolvedValueOnce({
      id: "chart-1",
      coverImageUrl: KEY,
      project: { userId: "user-1" },
    });
    const { optimizeCoverImage } = await import("@/lib/actions/storage/cover-optimization");

    const outcome = await withinTheLimit(optimizeCoverImage("chart-1", KEY));

    expect(outcome).toEqual({ ok: false, reason: "Failed to process image" });
    expect(mockPrisma.chart.update).not.toHaveBeenCalled();
  });
});
