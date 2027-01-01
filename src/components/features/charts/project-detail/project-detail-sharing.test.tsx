import { beforeEach, describe, expect, it, vi } from "vitest";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { render, screen, userEvent, within } from "@/__tests__/test-utils";
import { createMockChartWithRelations, createMockSharedPiece } from "@/__tests__/mocks";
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
  // The boxes' own tests answer these; here a box only has to open
  getTakingOut: () => new Promise(() => {}),
  getStoppingSharing: () => new Promise(() => {}),
}));
vi.mock("@/lib/actions/storage/chart-file-actions", () => ({}));
vi.mock("@/lib/actions/storage/upload-actions", () => ({}));
vi.mock("@/lib/actions/shared-supply-actions", () => ({}));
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
      fabric: null,
    },
    {
      id: "p2",
      chartId: "c2",
      name: "Marigolds",
      status: "KITTING",
      percent: 12,
      coverKey: null,
      fabric: null,
    },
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
  ["a formal kit", { isFormalKit: true }, ["Add parts", "Delete Project"]],
  [
    "a project that shares already",
    { sharedWith: TRIO },
    ["Add parts", "Stop sharing supplies…", "Delete Project"],
  ],
])("offers %s no way to start sharing", async (_, options, items) => {
  page(options);

  expect(await menuItems()).toEqual(items);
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

const DESIGN = { stitchesWide: 64, stitchesHigh: 50, overCount: 2 };
const SKULL = { ...DESIGN, id: "p1", name: "Sugar Skull" };
const MARIGOLDS = { ...DESIGN, id: "p2", name: "Marigolds" };
const CASTLE = { ...DESIGN, id: "p9", name: "Castle" };

it.each([
  [
    "One supply list and one piece of fabric",
    "all are on one piece",
    createMockSharedPiece({ id: "f1", projects: [SKULL, MARIGOLDS] }),
    createMockSharedPiece({ id: "f1", projects: [SKULL, MARIGOLDS] }),
  ],
  [
    "One supply list, a piece of fabric each",
    "each has one of its own",
    createMockSharedPiece({ id: "f1", projects: [SKULL] }),
    createMockSharedPiece({ id: "f2", projects: [MARIGOLDS] }),
  ],
  [
    "One supply list",
    "one of them has none",
    createMockSharedPiece({ id: "f1", projects: [SKULL] }),
    null,
  ],
  [
    "One supply list",
    "one is on a piece with a project that no longer shares",
    createMockSharedPiece({ id: "f1", projects: [SKULL, CASTLE] }),
    createMockSharedPiece({ id: "f2", projects: [MARIGOLDS] }),
  ],
])("says “%s” where %s", (line, _, skulls, marigolds) => {
  const [skull, other] = TRIO.projects;
  page({
    sharedWith: {
      ...TRIO,
      projects: [
        { ...skull, fabric: skulls },
        { ...other, fabric: marigolds },
      ],
    },
  });

  expect(screen.getByText(line)).toBeInTheDocument();
});

it.each([
  ["taken out while others share too", TRIO, "Take Sugar Skull out of Day of the Dead Trio?"],
  [
    "the end of sharing when it is the only one left",
    { ...TRIO, projects: TRIO.projects.slice(0, 1) },
    "Stop sharing Day of the Dead Trio?",
  ],
])("opens the box for a project %s", async (_, sharedWith, title) => {
  page({ sharedWith });

  await userEvent.click(screen.getByLabelText("Project actions"));
  await userEvent.click(await screen.findByRole("menuitem", { name: "Stop sharing supplies…" }));

  expect(await screen.findByRole("dialog", { name: title })).toBeInTheDocument();
});
