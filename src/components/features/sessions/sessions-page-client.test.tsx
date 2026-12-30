import { beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen, userEvent } from "@/__tests__/test-utils";
import { NuqsTestingAdapter, type UrlUpdateEvent } from "nuqs/adapters/testing";
import { SessionsPageClient } from "./sessions-page-client";
import type { SessionListPage, SessionSort, StitchSessionRow } from "@/types/session";

const mockLogSessionModal = vi.fn();
vi.mock("./log-session-modal", () => ({
  LogSessionModal: (props: unknown) => {
    mockLogSessionModal(props);
    return null;
  },
}));

vi.mock("./session-table", () => ({
  SessionTable: ({
    sessions,
    onEditSession,
    serverSort,
  }: {
    sessions: StitchSessionRow[];
    onEditSession: (s: StitchSessionRow) => void;
    serverSort: { sort: SessionSort; onSortChange: (sort: SessionSort) => void };
  }) => (
    <div data-testid="session-table">
      <button type="button" onClick={() => onEditSession(sessions[0])}>
        Edit first session
      </button>
      <button
        type="button"
        onClick={() => serverSort.onSortChange({ field: "stitches", dir: "asc" })}
      >
        Sort by {serverSort.sort.field} {serverSort.sort.dir}
      </button>
    </div>
  ),
}));

const session: StitchSessionRow = {
  id: "s-1",
  projectId: "p-1",
  projectName: "Autumn Sampler",
  date: new Date("2026-08-17T00:00:00.000Z"),
  stitchCount: 250,
  timeSpentMinutes: 60,
  photoKey: null,
  createdAt: new Date("2026-08-17T00:00:00.000Z"),
  parts: [],
};

const onUrlUpdate = vi.fn<(event: UrlUpdateEvent) => void>();

function renderClient(
  sessions: StitchSessionRow[] | null,
  list: Partial<SessionListPage> = {},
  searchParams = "",
) {
  const sessionList = sessions && {
    sessions,
    total: sessions.length,
    page: 1,
    totalPages: sessions.length > 0 ? 1 : 0,
    ...list,
  };
  return render(
    <NuqsTestingAdapter searchParams={searchParams} onUrlUpdate={onUrlUpdate}>
      <SessionsPageClient
        sessionList={sessionList}
        activeProjects={[]}
        projectsUnavailable={false}
        imageUrls={{}}
      />
    </NuqsTestingAdapter>,
  );
}

function lastUrlUpdate() {
  const event = onUrlUpdate.mock.lastCall?.[0];
  if (!event) throw new Error("The address was not updated");
  return event;
}

beforeEach(() => {
  onUrlUpdate.mockClear();
});

describe("SessionsPageClient", () => {
  it("hands the dialog the session's project name, so a finished project's session names it", async () => {
    const user = userEvent.setup();
    renderClient([session]);

    await user.click(screen.getByRole("button", { name: "Edit first session" }));

    expect(mockLogSessionModal).toHaveBeenLastCalledWith(
      expect.objectContaining({
        isOpen: true,
        editSession: expect.objectContaining({ id: "s-1", projectName: "Autumn Sampler" }),
      }),
    );
  });

  it("hands the dialog the session's split and its project's parts, so an edit keeps them", async () => {
    const user = userEvent.setup();
    const parts = [{ partId: "mar", stitches: 150 }];
    const projectParts = [
      {
        id: "mar",
        name: "March",
        finished: true,
        stitched: 150,
        untracked: 0,
        finishDay: null,
        size: 0,
        stitchCount: null,
      },
    ];
    renderClient([{ ...session, parts, projectParts }]);

    await user.click(screen.getByRole("button", { name: "Edit first session" }));

    expect(mockLogSessionModal).toHaveBeenLastCalledWith(
      expect.objectContaining({ editSession: expect.objectContaining({ parts, projectParts }) }),
    );
  });

  it("lists the sessions when they load", () => {
    renderClient([session]);

    expect(screen.getByTestId("session-table")).toBeInTheDocument();
    expect(screen.getByText("1 session logged")).toBeInTheDocument();
  });

  it("says none are logged yet when the account genuinely has none", () => {
    renderClient([]);

    expect(screen.getByText(/no stitching sessions logged yet/i)).toBeInTheDocument();
    expect(screen.queryByText(/temporarily unavailable/i)).not.toBeInTheDocument();
  });

  it("says the sessions could not load — never that there are none — when the query fails", () => {
    renderClient(null);

    expect(screen.getByText(/temporarily unavailable/i)).toBeInTheDocument();
    expect(screen.queryByText(/no stitching sessions logged yet/i)).not.toBeInTheDocument();
    expect(screen.queryByTestId("session-table")).not.toBeInTheDocument();
  });

  it("still offers the log-session button when the sessions could not load", () => {
    renderClient(null);

    expect(screen.getByRole("button", { name: /log session/i })).toBeInTheDocument();
  });

  describe("page by page", () => {
    it("counts every session logged, not the ones on this page", () => {
      renderClient([session], { total: 1060, totalPages: 43 });

      expect(screen.getByText("1,060 sessions logged")).toBeInTheDocument();
    });

    it("Next asks the server for the next page", async () => {
      const user = userEvent.setup();
      renderClient([session], { total: 60, page: 2, totalPages: 3 }, "?page=2");

      await user.click(screen.getByRole("button", { name: "Next" }));

      expect(lastUrlUpdate().searchParams.get("page")).toBe("3");
      // nuqs only refetches the page's data when an update is not shallow
      expect(lastUrlUpdate().options.shallow).toBe(false);
    });

    it("Previous counts from the page shown, not from an address past the end", async () => {
      const user = userEvent.setup();
      renderClient([session], { total: 75, page: 3, totalPages: 3 }, "?page=99");

      await user.click(screen.getByRole("button", { name: "Previous" }));

      expect(lastUrlUpdate().searchParams.get("page")).toBe("2");
    });

    it("a new sort asks the server for it, from the first page", async () => {
      const user = userEvent.setup();
      renderClient([session], { total: 60, page: 2, totalPages: 3 }, "?page=2");

      await user.click(screen.getByRole("button", { name: "Sort by date desc" }));

      const { searchParams, options } = lastUrlUpdate();
      expect(searchParams.get("sort")).toBe("stitches");
      expect(searchParams.get("dir")).toBe("asc");
      expect(searchParams.get("page")).toBeNull();
      expect(options.shallow).toBe(false);
    });

    it("shows no page buttons when everything fits on one page", () => {
      renderClient([session]);

      expect(screen.queryByRole("button", { name: "Next" })).not.toBeInTheDocument();
    });
  });
});
