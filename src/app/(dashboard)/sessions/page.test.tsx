import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ReactElement } from "react";
import type { SessionsPageClient } from "@/components/features/sessions/sessions-page-client";

const mockGetAllSessions = vi.fn();
const mockGetActiveProjectsForPicker = vi.fn();
const mockGetPresignedImageUrls = vi.fn();

vi.mock("@/lib/actions/session-actions", () => ({
  getAllSessions: (...args: unknown[]) => mockGetAllSessions(...args),
  getActiveProjectsForPicker: (...args: unknown[]) => mockGetActiveProjectsForPicker(...args),
}));
vi.mock("@/lib/actions/storage/upload-actions", () => ({
  getPresignedImageUrls: (...args: unknown[]) => mockGetPresignedImageUrls(...args),
}));
vi.mock("@/components/features/sessions/sessions-page-client", () => ({
  SessionsPageClient: () => null,
}));

type ClientProps = Parameters<typeof SessionsPageClient>[0];

async function loadPage(searchParams: Record<string, string>): Promise<ClientProps> {
  // A fresh module per load: nuqs keeps one request's parsed address in the cache it exports
  vi.resetModules();
  const { default: SessionsPage } = await import("./page");
  const tree = (await SessionsPage({
    searchParams: Promise.resolve(searchParams),
  })) as ReactElement<{ children: ReactElement<ClientProps>[] }>;
  const client = tree.props.children.find((child) => "sessionList" in child.props);
  if (!client) throw new Error("The page did not render the sessions list");
  return client.props;
}

describe("SessionsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetActiveProjectsForPicker.mockResolvedValue({ success: true, projects: [] });
    mockGetPresignedImageUrls.mockResolvedValue({});
    mockGetAllSessions.mockResolvedValue({
      success: true,
      sessions: [
        { id: "s1", photoKey: "sessions/p1/one.webp" },
        { id: "s2", photoKey: null },
      ],
      total: 60,
      page: 2,
      totalPages: 3,
    });
  });

  it("asks for the page and order the address names", async () => {
    await loadPage({ page: "2", sort: "time", dir: "asc" });

    expect(mockGetAllSessions).toHaveBeenCalledWith({ page: 2, sort: "time", dir: "asc" });
  });

  it("asks for the newest sessions when the address names nothing it knows", async () => {
    await loadPage({ page: "banana", sort: "photoKey" });

    expect(mockGetAllSessions).toHaveBeenCalledWith({ page: 1, sort: "date", dir: "desc" });
  });

  it("makes photo links for the sessions on this page only", async () => {
    const props = await loadPage({ page: "2" });

    expect(mockGetPresignedImageUrls).toHaveBeenCalledExactlyOnceWith(["sessions/p1/one.webp"]);
    expect(props.sessionList).toMatchObject({ total: 60, page: 2, totalPages: 3 });
  });

  it("hands the list null, not an empty log, when the sessions could not load", async () => {
    mockGetAllSessions.mockResolvedValue({ success: false, error: "Failed to load sessions" });

    const props = await loadPage({});

    expect(props.sessionList).toBeNull();
  });
});
