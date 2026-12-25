import { describe, expect, it, vi } from "vitest";
import { render, screen, userEvent } from "@/__tests__/test-utils";
import DashboardError from "./error";

describe("DashboardError", () => {
  it("offers Try again and nothing about signing in, whatever the error's message says", async () => {
    const reset = vi.fn();
    render(
      <DashboardError
        error={new Error("Cannot read properties of undefined (reading 'sessions')")}
        reset={reset}
      />,
    );

    expect(screen.getByText("An unexpected error occurred.")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Go to login" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalledOnce();
  });
});
