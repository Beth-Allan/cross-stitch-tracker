import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, userEvent } from "@/__tests__/test-utils";
import { followPartsSum, keepOwnCount } from "@/lib/actions/part-actions";
import { PartsDisagreeNotice } from "./parts-disagree-notice";

vi.mock("@/lib/actions/part-actions", () => ({ followPartsSum: vi.fn(), keepOwnCount: vi.fn() }));

function renderNotice({ hasDimensions = true } = {}) {
  render(
    <PartsDisagreeNotice
      projectId="proj-1"
      chartId="chart-1"
      disagreement={{ ownCount: 10000, partsSum: 12400, hasDimensions }}
    />,
  );
}

const button = (name: string) => screen.getByRole("button", { name });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(keepOwnCount).mockResolvedValue({ success: true });
  vi.mocked(followPartsSum).mockResolvedValue({ success: true });
});

describe("PartsDisagreeNotice", () => {
  it("names both figures and says which one is in use", () => {
    renderNotice();

    expect(screen.getByText("The parts add up to 12,400 stitches")).toBeInTheDocument();
    expect(
      screen.getByText("The project's own stitch count says 10,000, so 10,000 is the one in use."),
    ).toBeInTheDocument();
  });

  it("keeps her count", async () => {
    renderNotice();
    await userEvent.click(button("Keep 10,000"));

    expect(keepOwnCount).toHaveBeenCalledWith("proj-1", { ownCount: 10000, partsSum: 12400 });
    expect(followPartsSum).not.toHaveBeenCalled();
  });

  it("uses the parts' sum", async () => {
    renderNotice();
    await userEvent.click(button("Use 12,400"));

    expect(followPartsSum).toHaveBeenCalledWith("proj-1", { ownCount: 10000, partsSum: 12400 });
    expect(keepOwnCount).not.toHaveBeenCalled();
  });

  it("asks for the chart's width × height before it offers the parts' sum", async () => {
    renderNotice({ hasDimensions: false });

    expect(screen.queryByRole("button", { name: "Use 12,400" })).not.toBeInTheDocument();
    expect(
      screen.getByText("To use 12,400, add the chart's width × height first."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Add width × height" })).toHaveAttribute(
      "href",
      "/charts/chart-1/edit",
    );

    await userEvent.click(button("Keep 10,000"));
    expect(keepOwnCount).toHaveBeenCalledTimes(1);
  });

  it("says so when the save is refused, and lets her try again", async () => {
    vi.mocked(followPartsSum).mockResolvedValueOnce({
      success: false,
      error: "These numbers have changed. Reload the page and look again.",
    });
    renderNotice();
    await userEvent.click(button("Use 12,400"));

    expect(await screen.findByRole("alert")).toHaveTextContent("These numbers have changed.");
    expect(button("Use 12,400")).toBeEnabled();
  });

  it("takes one answer at a time", async () => {
    vi.mocked(keepOwnCount).mockReturnValueOnce(new Promise(() => {}));
    renderNotice();
    await userEvent.click(button("Keep 10,000"));

    expect(button("Keep 10,000")).toBeDisabled();
    expect(button("Use 12,400")).toBeDisabled();
  });
});
