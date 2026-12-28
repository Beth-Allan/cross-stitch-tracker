import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, userEvent, waitFor } from "@/__tests__/test-utils";
import { StartNextStar } from "./start-next-star";

const setWantToStartNext = vi.hoisted(() => vi.fn());
vi.mock("@/lib/actions/chart-actions", () => ({ setWantToStartNext }));

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

function star() {
  return screen.getByRole("button", { name: "Want to start Winter Sampler next" });
}

function renderStar(marked: boolean) {
  return render(<StartNextStar chartId="chart-1" chartName="Winter Sampler" marked={marked} />);
}

describe("StartNextStar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setWantToStartNext.mockResolvedValue({ success: true });
  });

  it.each([true, false])("one click saves the opposite of %s", async (marked) => {
    renderStar(marked);
    expect(star()).toHaveAttribute("aria-pressed", String(marked));

    await userEvent.click(star());

    expect(setWantToStartNext).toHaveBeenCalledExactlyOnceWith("chart-1", !marked);
    await waitFor(() => expect(toast.success).toHaveBeenCalledOnce());
  });

  it("fills in before the save has finished", async () => {
    let finish: (result: { success: true }) => void = () => {};
    setWantToStartNext.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    renderStar(false);

    await userEvent.click(star());

    expect(star()).toHaveAttribute("aria-pressed", "true");
    expect(toast.success).not.toHaveBeenCalled();
    finish({ success: true });
    await waitFor(() => expect(toast.success).toHaveBeenCalledOnce());
  });

  it.each([
    ["is refused", () => Promise.resolve({ success: false, error: "Chart not found" })],
    ["never arrives", () => Promise.reject(new Error("offline"))],
  ])("goes back and says so when the save %s", async (_case, save) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    setWantToStartNext.mockImplementation(save);
    renderStar(false);

    await userEvent.click(star());

    await waitFor(() => expect(toast.error).toHaveBeenCalledOnce());
    expect(star()).toHaveAttribute("aria-pressed", "false");
    expect(toast.success).not.toHaveBeenCalled();
  });
});
