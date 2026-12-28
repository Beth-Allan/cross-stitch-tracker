import { describe, expect, it, vi } from "vitest";
import { render, screen, userEvent, waitFor } from "@/__tests__/test-utils";
import { InlineDesignerDialog } from "./inline-designer-dialog";

describe("InlineDesignerDialog", () => {
  it.each([
    ["left empty", ""],
    ["typed", "https://example.com"],
  ])("hands over the website as it was %s, leaving a blank to the server", async (_, website) => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <InlineDesignerDialog
        open
        onOpenChange={vi.fn()}
        initialName="Jane Doe"
        onSubmit={onSubmit}
      />,
    );

    if (website) await user.type(screen.getByLabelText(/website/i), website);
    await user.click(screen.getByRole("button", { name: "Add Designer" }));

    expect(onSubmit).toHaveBeenCalledWith("Jane Doe", website);
  });

  it("asks for a name rather than sending a blank one", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <InlineDesignerDialog open onOpenChange={vi.fn()} initialName="   " onSubmit={onSubmit} />,
    );

    await user.click(screen.getByRole("button", { name: "Add Designer" }));

    expect(screen.getByText(/name is required/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("stays open while it adds, so a designer backed out of cannot arrive late", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    let finish: () => void = () => {};
    const onSubmit = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    render(
      <InlineDesignerDialog
        open
        onOpenChange={onOpenChange}
        initialName="Jane Doe"
        onSubmit={onSubmit}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Add Designer" }));
    await screen.findByRole("button", { name: "Adding..." });
    await user.keyboard("{Escape}");
    expect(onOpenChange).not.toHaveBeenCalled();

    finish();
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });
});
