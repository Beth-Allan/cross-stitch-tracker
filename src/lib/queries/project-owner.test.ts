import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMockPrisma } from "@/__tests__/mocks";

const mockPrisma = createMockPrisma();
vi.mock("@/lib/db", () => ({ prisma: mockPrisma }));
vi.mock("@/lib/auth", () => ({
  auth: vi.fn().mockResolvedValue({ user: { id: "user-1", email: "test@test.com" } }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));

// Outside a server render React's own `cache` remembers nothing, so this stands in for one render
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  cache: (read: (...args: string[]) => unknown) => {
    const answers = new Map<string, unknown>();
    return (...args: string[]) => {
      const key = args.join("|");
      if (!answers.has(key)) answers.set(key, read(...args));
      return answers.get(key);
    };
  },
}));

describe("findOwnedProject", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
  });

  it("returns the user's own project with its chart's name", async () => {
    mockPrisma.project.findUnique.mockResolvedValueOnce({
      userId: "user-1",
      chart: { name: "My Pattern" },
    });
    const { findOwnedProject } = await import("./project-owner");

    expect(await findOwnedProject("proj-1", "user-1")).toEqual({ chartName: "My Pattern" });
  });

  it("returns null for another user's project, and for one that does not exist", async () => {
    mockPrisma.project.findUnique.mockResolvedValueOnce({
      userId: "someone-else",
      chart: { name: "Theirs" },
    });
    mockPrisma.project.findUnique.mockResolvedValueOnce(null);
    const { findOwnedProject } = await import("./project-owner");

    expect(await findOwnedProject("proj-theirs", "user-1")).toBeNull();
    expect(await findOwnedProject("proj-missing", "user-1")).toBeNull();
  });

  it("is asked once for the chart page's supplies, sessions and session totals", async () => {
    mockPrisma.project.findUnique.mockResolvedValue({
      userId: "user-1",
      chart: { name: "My Pattern" },
    });
    mockPrisma.projectThread.findMany.mockResolvedValue([]);
    mockPrisma.projectBead.findMany.mockResolvedValue([]);
    mockPrisma.projectSpecialty.findMany.mockResolvedValue([]);
    mockPrisma.stitchSession.findMany.mockResolvedValue([]);
    mockPrisma.stitchSession.aggregate.mockResolvedValue({
      _sum: { stitchCount: 0 },
      _count: { id: 0 },
      _min: { date: null },
    });
    const { getProjectSupplies } = await import("@/lib/actions/supply-actions");
    const { getSessionsForProject, getProjectSessionStats } =
      await import("@/lib/actions/session-actions");

    const [supplies, sessions, stats] = await Promise.all([
      getProjectSupplies("proj-1"),
      getSessionsForProject("proj-1"),
      getProjectSessionStats("proj-1"),
    ]);

    expect(supplies).toEqual({ threads: [], beads: [], specialty: [] });
    expect(sessions.success).toBe(true);
    expect(stats.success).toBe(true);
    expect(mockPrisma.project.findUnique).toHaveBeenCalledTimes(1);
  });
});
