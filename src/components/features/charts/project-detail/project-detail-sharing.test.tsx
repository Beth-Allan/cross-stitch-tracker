import { beforeEach, describe, expect, it, vi } from "vitest";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { render, screen, userEvent, within } from "@/__tests__/test-utils";
import { createMockChartWithRelations } from "@/__tests__/mocks";
import type { SharedProjects } from "@/types/shared-projects";

const push = vi.fn();
const startSharedProjects = vi.fn();
vi.mock("@/lib/actions/shared-project-actions", () => ({
  addToSharedProjects: vi.fn(),
  getProjectsToShare: vi.fn().mockResolvedValue({
    success: true,
    projects: [
      { id: "p1", name: "Sugar Skull", status: "UNSTARTED", coverUrl: null, whyNot: null },
    ],
  }),
  startSharedProjects: (...args: unknown[]) => startSharedProjects(...args),
}));
vi.mock("@/lib/actions/storage/chart-file-actions", () => ({}));
vi.mock("@/lib/actions/storage/upload-actions", () => ({}));
vi.mock("@/lib/actions/supply-actions", () => ({}));
vi.mock("@/lib/actions/part-actions", () => ({}));
vi.mock("@/lib/actions/session-actions", () => ({}));
vi.mock("@/lib/actions/fabric-actions", () => ({}));
vi.mock("@/lib/actions/pattern-dive-actions", () => ({}));
vi.mock("@/lib/actions/chart-actions", () => ({ deleteChart: vi.fn() }));
vi.mock("./hero-cover-banner", () => ({ HeroCoverBanner: () => null }));
vi.mock("./hero-status-badge", () => ({ HeroStatusBadge: () => null }));
vi.mock("./chart-file-list", () => ({ ChartFileList: () => null }));
vi.mock("@/components/features/supply-table/supply-table", () => ({ SupplyTable: () => null }));
vi.mock("@/components/features/sessions/project-sessions-tab", () => ({
  ProjectSessionsTab: () => null,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const { ProjectDetailPage } = await import("./project-detail-page");

const TRIO: SharedProjects = {
  id: "g1",
  name: "Day of the Dead Trio",
  projects: [
    {
      id: "p1",
      chartId: "c1",
      name: "Sugar Skull",
      status: "UNSTARTED",
      percent: 0,
      coverKey: null,
    },
    { id: "p2", chartId: "c2", name: "Marigolds", status: "KITTING", percent: 12, coverKey: null },
  ],
};

const QUESTION = "Buying thread for this and other projects in one go?";

function page({ isFormalKit = false, sharedWith = null as SharedProjects | null } = {}) {
  render(
    <ProjectDetailPage
      chart={createMockChartWithRelations({
        id: "c1",
        name: "Sugar Skull",
        isFormalKit,
        project: { id: "p1", groupId: sharedWith?.id ?? null },
      })}
      imageUrls={{}}
      supplies={{ threads: [], beads: [], specialty: [] }}
      sessions={[]}
      sessionStats={null}
      activeProjects={[]}
      sharedWith={sharedWith}
    />,
    { wrapper: withNuqsTestingAdapter({ hasMemory: true }) },
  );
}

async function menuItems() {
  await userEvent.click(screen.getByLabelText("Project actions"));
  const names = (await screen.findAllByRole("menuitem")).map((item) => item.textContent);
  await userEvent.keyboard("{Escape}");
  return names;
}

beforeEach(() => vi.clearAllMocks());

describe("a project that shares with nothing", () => {
  it("offers to share in its menu, between Add parts and Delete Project, and has no card", async () => {
    page();

    expect(await menuItems()).toEqual(["Add parts", "Share supplies…", "Delete Project"]);
    expect(screen.queryByRole("heading", { name: "Shared projects" })).not.toBeInTheDocument();
  });

  it("offers it on the Supplies tab, and goes to the shared page once it is done", async () => {
    startSharedProjects.mockResolvedValue({ success: true, sharedProjectsId: "g1" });
    page();

    await userEvent.click(screen.getByRole("tab", { name: "Supplies" }));
    expect(screen.getByText(QUESTION)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Share supplies…" }));
    await userEvent.type(await screen.findByLabelText("Name"), "Trio");
    await userEvent.click(await screen.findByRole("button", { name: "Share 1 project" }));

    expect(startSharedProjects).toHaveBeenCalledWith({ name: "Trio", projectIds: ["p1"] });
    expect(push).toHaveBeenCalledWith("/charts/shared/g1");
  });

  it("opens the same box from the menu", async () => {
    page();

    await userEvent.click(screen.getByLabelText("Project actions"));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Share supplies…" }));

    expect(
      await screen.findByRole("dialog", { name: "Share supplies with other projects" }),
    ).toBeInTheDocument();
  });
});

it.each([
  ["a formal kit", { isFormalKit: true }],
  ["a project that shares already", { sharedWith: TRIO }],
])("offers %s no way to start sharing", async (_, options) => {
  page(options);

  expect(await menuItems()).toEqual(["Add parts", "Delete Project"]);
  await userEvent.click(screen.getByRole("tab", { name: "Supplies" }));
  expect(screen.queryByText(QUESTION)).not.toBeInTheDocument();
});

it("names the shared projects on the Overview, with the others and a way to their page", () => {
  page({ sharedWith: TRIO });

  expect(screen.getByText("Day of the Dead Trio")).toBeInTheDocument();
  expect(screen.getByText("One supply list")).toBeInTheDocument();
  const others = within(screen.getByRole("list", { name: "The other projects" }));
  expect(others.getAllByRole("listitem").map((row) => row.textContent)).toEqual([
    "MarigoldsKitting12%",
  ]);
  expect(screen.getByRole("link", { name: "Open Day of the Dead Trio" })).toHaveAttribute(
    "href",
    "/charts/shared/g1",
  );
});
