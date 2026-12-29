/**
 * Whose photo a session may record. The rows here are held in memory and storage is watched
 * at the client, so each test reads what was saved and which objects were removed.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  assertFailure,
  assertSuccess,
  createMockPrisma,
  createMockStitchSession,
} from "@/__tests__/mocks";
import type { StitchSession } from "@/generated/prisma/client";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn().mockResolvedValue({ user: { id: "user-1", name: "Test", email: "test@test.com" } }),
}));

const mockPrisma = createMockPrisma();
vi.mock("@/lib/db", () => ({ prisma: mockPrisma }));

const mockRevalidateTag = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: mockRevalidateTag }));

vi.mock("@/lib/queries/stats/record-detection", () => ({
  detectBrokenRecords: vi.fn().mockResolvedValue([]),
}));

const mockSend = vi.fn();
vi.mock("@/lib/r2", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/r2")>()),
  getReadTarget: async () => ({ client: { send: mockSend }, bucket: "test-bucket" }),
  getWriteTarget: () => ({ client: { send: mockSend }, bucket: "test-bucket" }),
}));

const image = {
  metadata: async () => ({ format: "jpeg" }),
  resize: () => image,
  webp: () => image,
  toBuffer: async () => Buffer.from("smaller"),
};
vi.mock("sharp", () => ({ default: () => image }));
vi.mock("nanoid", () => ({ nanoid: () => "new" }));

const PROJECT_OWNERS: Record<string, string> = {
  "proj-1": "user-1",
  "proj-2": "user-1",
  "proj-theirs": "user-2",
};

const FOREIGN_PHOTO_ERROR =
  "The session was not saved. That photo does not belong to it. Choose the photo again, then save.";

let rows: Map<string, StitchSession>;

function saveRow(overrides: Partial<StitchSession> & { id: string }) {
  const row = createMockStitchSession({ projectId: "proj-1", ...overrides });
  rows.set(row.id, row);
  return row;
}

function project(id: string) {
  return {
    id,
    userId: PROJECT_OWNERS[id],
    chartId: `chart-of-${id}`,
    startingStitches: 0,
    stitchesCompleted: 0,
    parts: [],
    chart: { stitchCount: 10000, stitchesWide: 0, stitchesHigh: 0 },
  };
}

function removedKeys(): string[] {
  return mockSend.mock.calls
    .map(([command]) => command as { constructor: { name: string }; input: { Key: string } })
    .filter((command) => command.constructor.name === "DeleteObjectCommand")
    .map((command) => command.input.Key);
}

function form(photoKey: string | null, projectId = "proj-1") {
  return { projectId, date: "2026-04-10", stitchCount: 100, timeSpentMinutes: null, photoKey };
}

describe("a session's photo belongs to it", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    rows = new Map();

    mockSend.mockImplementation(async () => ({ Body: [new Uint8Array([1, 2, 3])] }));

    mockPrisma.project.findUnique.mockImplementation(async ({ where }) =>
      where.id in PROJECT_OWNERS ? project(where.id) : null,
    );
    mockPrisma.project.findFirst.mockImplementation(async ({ where }) =>
      PROJECT_OWNERS[where.id] === where.userId ? { id: where.id } : null,
    );
    mockPrisma.stitchSession.findUnique.mockImplementation(async ({ where }) => {
      const row = rows.get(where.id);
      return row ? { ...row, project: project(row.projectId) } : null;
    });
    mockPrisma.stitchSession.findFirst.mockImplementation(
      async ({ where }) => [...rows.values()].find((r) => r.photoKey === where.photoKey) ?? null,
    );
    mockPrisma.stitchSession.create.mockImplementation(async ({ data }) =>
      saveRow({ ...data, id: "session-new" }),
    );
    mockPrisma.stitchSession.update.mockImplementation(async ({ where, data }) =>
      saveRow({ ...rows.get(where.id), ...data, id: where.id }),
    );
    mockPrisma.stitchSession.aggregate.mockResolvedValue({ _sum: { stitchCount: 100 } });
    mockPrisma.project.update.mockResolvedValue({ stitchesCompleted: 100 });
    mockPrisma.$transaction.mockImplementation(async (work: (tx: unknown) => unknown) =>
      work(mockPrisma),
    );
  });

  describe("a photo that is not this session's is refused", () => {
    const NOT_OWN = [
      ["another session's shrunken photo", "sessions/session-other/opt-abc.webp"],
      ["another session's photo as uploaded", "sessions/proj-1/abc-other.jpg"],
      ["a chart's cover", "covers/chart-1/opt-abc.webp"],
      ["a cover filed under Beth's own project", "covers/proj-1/abc-cover.jpg"],
      ["a chart's file", "files/chart-1/abc-pattern.pdf"],
      ["a photo uploaded under someone else's project", "sessions/proj-theirs/abc-photo.jpg"],
      ["a photo under a project that does not exist", "sessions/unsaved/abc-photo.jpg"],
      ["text that is no storage key", "../../somewhere-else"],
      ["an empty key", ""],
    ] as const;

    beforeEach(() => {
      saveRow({ id: "session-other", photoKey: "sessions/session-other/opt-abc.webp" });
      saveRow({ id: "session-raw", photoKey: "sessions/proj-1/abc-other.jpg" });
      saveRow({ id: "session-1", photoKey: "sessions/session-1/opt-mine.webp" });
    });

    it.each(NOT_OWN)("createSession refuses %s", async (_what, key) => {
      const { createSession } = await import("./session-actions");

      const result = await createSession(form(key));

      assertFailure(result);
      expect(result.error).toBe(FOREIGN_PHOTO_ERROR);
      expect(rows.has("session-new")).toBe(false);
      expect(mockSend).not.toHaveBeenCalled();
      expect(mockRevalidateTag).not.toHaveBeenCalled();
    });

    it.each(NOT_OWN)("updateSession refuses %s", async (_what, key) => {
      const { updateSession } = await import("./session-actions");

      const result = await updateSession("session-1", form(key));

      assertFailure(result);
      expect(result.error).toBe(FOREIGN_PHOTO_ERROR);
      expect(rows.get("session-1")?.photoKey).toBe("sessions/session-1/opt-mine.webp");
      expect(mockSend).not.toHaveBeenCalled();
      expect(mockRevalidateTag).not.toHaveBeenCalled();
    });
  });

  describe("Beth's own saves go through", () => {
    it("records a new photo, and removes only the upload it was made from", async () => {
      const { createSession } = await import("./session-actions");

      assertSuccess(await createSession(form("sessions/proj-1/abc-photo.jpg")));

      expect(rows.get("session-new")?.photoKey).toBe("sessions/session-new/opt-new.webp");
      expect(removedKeys()).toEqual(["sessions/proj-1/abc-photo.jpg"]);
    });

    it("records a photo picked before the project was changed", async () => {
      const { createSession } = await import("./session-actions");

      assertSuccess(await createSession(form("sessions/proj-1/abc-photo.jpg", "proj-2")));

      expect(rows.get("session-new")).toMatchObject({
        projectId: "proj-2",
        photoKey: "sessions/session-new/opt-new.webp",
      });
      expect(removedKeys()).toEqual(["sessions/proj-1/abc-photo.jpg"]);
    });

    it.each([
      ["a shrunken photo", "sessions/session-1/opt-mine.webp"],
      ["a photo that could not be shrunk", "sessions/proj-1/abc-mine.jpg"],
      ["a photo whose project has since gone", "sessions/proj-gone/abc-mine.jpg"],
    ])("an edit keeps %s it already has", async (_what, key) => {
      saveRow({ id: "session-1", photoKey: key });
      const { updateSession } = await import("./session-actions");

      assertSuccess(await updateSession("session-1", form(key)));

      expect(rows.get("session-1")?.photoKey).toBe(key);
      expect(removedKeys()).toEqual([]);
    });

    it("an edit that replaces the photo removes the upload and the old photo, nothing else", async () => {
      saveRow({ id: "session-1", photoKey: "sessions/session-1/opt-mine.webp" });
      const { updateSession } = await import("./session-actions");

      assertSuccess(await updateSession("session-1", form("sessions/proj-1/abc-newer.jpg")));

      expect(rows.get("session-1")?.photoKey).toBe("sessions/session-1/opt-new.webp");
      expect(removedKeys()).toEqual([
        "sessions/proj-1/abc-newer.jpg",
        "sessions/session-1/opt-mine.webp",
      ]);
    });
  });
});
