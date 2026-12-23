import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@/__tests__/test-utils";
import userEvent from "@testing-library/user-event";
import { PageControls } from "./page-controls";

describe("PageControls", () => {
  it("says which page is shown and moves one page either way", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(<PageControls page={2} totalPages={5} onPageChange={onPageChange} />);

    expect(screen.getByText("Page 2 of 5")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Previous" }));
    expect(onPageChange).toHaveBeenLastCalledWith(1);
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(onPageChange).toHaveBeenLastCalledWith(3);
  });

  it("stops at the first and last page", () => {
    const { rerender } = render(<PageControls page={1} totalPages={2} onPageChange={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();

    rerender(<PageControls page={2} totalPages={2} onPageChange={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Previous" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
  });

  it("renders nothing for a single page", () => {
    const { container } = render(<PageControls page={1} totalPages={1} onPageChange={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });
});
