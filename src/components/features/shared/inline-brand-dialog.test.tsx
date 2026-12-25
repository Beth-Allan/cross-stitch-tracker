import { describe, expect, it, vi } from "vitest";
import { render, screen, userEvent } from "@/__tests__/test-utils";
import { InlineBrandDialog } from "./inline-brand-dialog";

describe("InlineBrandDialog", () => {
  it.each([
    ["left empty", ""],
    ["typed", "https://example.com"],
  ])("hands over the website as it was %s, leaving a blank to the server", async (_, website) => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <InlineBrandDialog open onOpenChange={vi.fn()} initialName="Anchor" onSubmit={onSubmit} />,
    );

    if (website) await user.type(screen.getByLabelText(/website/i), website);
    await user.click(screen.getByRole("button", { name: "Add Brand" }));

    expect(onSubmit).toHaveBeenCalledWith("Anchor", website);
  });

  it("asks for a name rather than sending a blank one", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<InlineBrandDialog open onOpenChange={vi.fn()} initialName="   " onSubmit={onSubmit} />);

    await user.click(screen.getByRole("button", { name: "Add Brand" }));

    expect(screen.getByText(/name is required/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("opens on the name searched for each time, and keeps what is typed while it is open", async () => {
    const user = userEvent.setup();
    const dialog = (open: boolean, initialName: string) => (
      <InlineBrandDialog
        open={open}
        onOpenChange={vi.fn()}
        initialName={initialName}
        onSubmit={vi.fn()}
      />
    );
    const { rerender } = render(dialog(false, ""));

    rerender(dialog(true, "Anchor"));
    expect(screen.getByLabelText(/name/i)).toHaveValue("Anchor");

    await user.type(screen.getByLabelText(/name/i), " Threads");
    rerender(dialog(true, "Anchor"));
    expect(screen.getByLabelText(/name/i)).toHaveValue("Anchor Threads");

    rerender(dialog(false, "Anchor"));
    rerender(dialog(true, "Zweigart"));
    expect(screen.getByLabelText(/name/i)).toHaveValue("Zweigart");
  });
});
