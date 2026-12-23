import { describe, it, expect, vi, beforeEach } from "vitest";
import { createMockPrisma } from "@/__tests__/mocks";

const mockPrisma = createMockPrisma();
vi.mock("@/lib/db", () => ({ prisma: mockPrisma }));

vi.mock("next/cache", () => ({
  unstable_cache: (fn: (...args: unknown[]) => unknown) => fn,
}));

describe("getFirstSessionYear", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("is the year of the user's earliest session, read as a calendar date", async () => {
    mockPrisma.stitchSession.aggregate.mockResolvedValue({
      _min: { date: new Date("2024-01-01T00:00:00.000Z") },
    });

    const { getFirstSessionYear } = await import("./first-session-year");

    expect(await getFirstSessionYear("user-1")).toBe(2024);
    expect(mockPrisma.stitchSession.aggregate).toHaveBeenCalledWith({
      where: { project: { userId: "user-1" } },
      _min: { date: true },
    });
  });

  it("is null when no session has been logged", async () => {
    mockPrisma.stitchSession.aggregate.mockResolvedValue({ _min: { date: null } });

    const { getFirstSessionYear } = await import("./first-session-year");

    expect(await getFirstSessionYear("user-1")).toBeNull();
  });
});
