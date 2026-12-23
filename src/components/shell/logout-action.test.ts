import { redirect } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockSignOut = vi.fn();
vi.mock("@/lib/auth", () => ({ signOut: (...args: unknown[]) => mockSignOut(...args) }));

describe("logoutAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lets signOut's redirect through to Next", async () => {
    mockSignOut.mockImplementationOnce(async () => redirect("/login"));
    const { logoutAction } = await import("./logout-action");

    await expect(logoutAction()).rejects.toMatchObject({
      digest: expect.stringContaining("NEXT_REDIRECT"),
    });
  });

  it("answers with a message when signing out fails", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    mockSignOut.mockRejectedValueOnce(new Error("network"));
    const { logoutAction } = await import("./logout-action");

    expect(await logoutAction()).toEqual({
      success: false,
      error: "Failed to log out. Please try again.",
    });
    spy.mockRestore();
  });
});
