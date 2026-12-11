import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@/__tests__/test-utils";
import userEvent from "@testing-library/user-event";
import { SessionsPageClient } from "./sessions-page-client";
import type { StitchSessionRow } from "@/types/session";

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
  }: {
    sessions: StitchSessionRow[];
    onEditSession: (s: StitchSessionRow) => void;
  }) => (
    <div data-testid="session-table">
      <button type="button" onClick={() => onEditSession(sessions[0])}>
        Edit first session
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
};

function renderClient(sessions: StitchSessionRow[] | null) {
  return render(
    <SessionsPageClient
      sessions={sessions}
      activeProjects={[]}
      projectsUnavailable={false}
      imageUrls={{}}
    />,
  );
}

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
});
