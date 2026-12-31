import { render, screen, type RenderOptions } from "@testing-library/react";
import type { ReactElement } from "react";

/**
 * App-level providers wrapper for tests.
 * Add context providers here as they're introduced (theme, auth, etc.).
 */
function AllProviders({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

function customRender(
  ui: ReactElement,
  options?: Omit<RenderOptions, "wrapper"> & { wrapper?: RenderOptions["wrapper"] },
) {
  const { wrapper, ...rest } = options ?? {};
  return render(ui, { wrapper: wrapper ?? AllProviders, ...rest });
}

// Re-export everything from RTL, override render with our wrapper
export * from "@testing-library/react";
export { customRender as render };
export { default as userEvent } from "@testing-library/user-event";

/** What each progress bar on the screen is filled to, in order. */
export const barValues = () =>
  screen.queryAllByRole("progressbar").map((bar) => bar.getAttribute("aria-valuenow"));
