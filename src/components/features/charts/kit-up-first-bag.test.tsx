import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, userEvent, waitFor } from "@/__tests__/test-utils";
import { KitUpFirstBag } from "./kit-up-first-bag";

const setKitUpFirst = vi.hoisted(() => vi.fn());
vi.mock("@/lib/actions/chart-actions", () => ({ setKitUpFirst }));

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

function bag() {
  return screen.getByRole("button", { name: "Kit up Winter Sampler first" });
}

function renderBag(marked: boolean) {
  return render(<KitUpFirstBag chartId="chart-1" chartName="Winter Sampler" marked={marked} />);
}

describe("KitUpFirstBag", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setKitUpFirst.mockResolvedValue({ success: true });
  });

  it.each([true, false])("one click saves the opposite of %s", async (marked) => {
    renderBag(marked);
    expect(bag()).toHaveAttribute("aria-pressed", String(marked));

    await userEvent.click(bag());

    expect(setKitUpFirst).toHaveBeenCalledExactlyOnceWith("chart-1", !marked);
    await waitFor(() => expect(toast.success).toHaveBeenCalledOnce());
  });

  it("fills in before the save has finished", async () => {
    let finish: (result: { success: true }) => void = () => {};
    setKitUpFirst.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    renderBag(false);

    await userEvent.click(bag());

    expect(bag()).toHaveAttribute("aria-pressed", "true");
    expect(toast.success).not.toHaveBeenCalled();
    finish({ success: true });
    await waitFor(() => expect(toast.success).toHaveBeenCalledOnce());
  });

  it.each([
    ["is refused", () => Promise.resolve({ success: false, error: "Chart not found" })],
    ["never arrives", () => Promise.reject(new Error("offline"))],
  ])("goes back and says so when the save %s", async (_case, save) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    setKitUpFirst.mockImplementation(save);
    renderBag(false);

    await userEvent.click(bag());

    await waitFor(() => expect(toast.error).toHaveBeenCalledOnce());
    expect(bag()).toHaveAttribute("aria-pressed", "false");
    expect(toast.success).not.toHaveBeenCalled();
  });
});
