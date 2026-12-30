import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, userEvent } from "@/__tests__/test-utils";
import { DeleteConfirmationDialog } from "./delete-confirmation-dialog";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

describe("DeleteConfirmationDialog", () => {
  const defaultProps = {
    open: true,
    onOpenChange: vi.fn(),
    title: "Delete Designer?",
    entityName: "Nora Corbett",
    chartCount: 8,
    entityType: "designer" as const,
    onConfirm: vi.fn().mockResolvedValue(undefined),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders title and description with entity name and chart count", () => {
    render(<DeleteConfirmationDialog {...defaultProps} />);

    expect(screen.getByText("Delete Designer?")).toBeInTheDocument();
    expect(screen.getByText(/Nora Corbett/)).toBeInTheDocument();
    expect(screen.getByText(/8 chart\(s\)/)).toBeInTheDocument();
  });

  it("calls onConfirm when Delete button is clicked", async () => {
    const user = userEvent.setup();
    render(<DeleteConfirmationDialog {...defaultProps} />);

    const deleteButton = screen.getByRole("button", { name: /^delete$/i });
    await user.click(deleteButton);

    expect(defaultProps.onConfirm).toHaveBeenCalledTimes(1);
  });

  it('description contains "Charts will NOT be deleted"', () => {
    render(<DeleteConfirmationDialog {...defaultProps} />);

    expect(screen.getByText(/Charts will NOT be deleted/)).toBeInTheDocument();
  });

  it("shows designer-specific unlink message for designer entity type", () => {
    render(<DeleteConfirmationDialog {...defaultProps} />);

    expect(screen.getByText(/will be unlinked from this designer/)).toBeInTheDocument();
  });

  it("shows genre-specific tag message for genre entity type", () => {
    render(
      <DeleteConfirmationDialog
        {...defaultProps}
        title="Delete Genre?"
        entityName="Fantasy"
        chartCount={12}
        entityType="genre"
      />,
    );

    expect(screen.getByText(/will lose this genre tag/)).toBeInTheDocument();
  });

  it("shows series-specific unassign message for series entity type", () => {
    render(
      <DeleteConfirmationDialog
        {...defaultProps}
        title="Delete Series?"
        entityName="Fairy Collection"
        chartCount={5}
        entityType="series"
      />,
    );

    expect(screen.getByText(/unassigned from this series/)).toBeInTheDocument();
    expect(screen.getByText(/Charts will NOT be deleted/)).toBeInTheDocument();
  });

  it("renders Cancel and Delete buttons", () => {
    render(<DeleteConfirmationDialog {...defaultProps} />);

    expect(screen.getByRole("button", { name: /cancel/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^delete$/i })).toBeInTheDocument();
  });

  it("closes dialog after successful onConfirm", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(
      <DeleteConfirmationDialog
        {...defaultProps}
        onOpenChange={onOpenChange}
        onConfirm={onConfirm}
      />,
    );
    await user.click(screen.getByRole("button", { name: /^delete$/i }));
    // Wait for the transition to complete
    await vi.waitFor(() => {
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  describe("a brand", () => {
    const brandProps = {
      ...defaultProps,
      title: "Delete Brand?",
      entityName: "DMC",
      entityType: "brand" as const,
    };

    it("says a brand still holding supplies cannot be deleted, and offers no delete", async () => {
      const user = userEvent.setup();
      render(<DeleteConfirmationDialog {...brandProps} chartCount={495} />);

      expect(
        screen.getByText(
          "This brand still has 495 supply items, so it can't be deleted. Delete them first.",
        ),
      ).toBeInTheDocument();
      expect(screen.queryByText(/will also be deleted/)).not.toBeInTheDocument();
      const deleteButton = screen.getByRole("button", { name: /^delete$/i });
      expect(deleteButton).toBeDisabled();
      await user.click(deleteButton);
      expect(brandProps.onConfirm).not.toHaveBeenCalled();
    });

    it("counts one supply item as one", () => {
      render(<DeleteConfirmationDialog {...brandProps} chartCount={1} />);

      expect(screen.getByText(/still has 1 supply item,/)).toBeInTheDocument();
    });

    it("offers to delete a brand with nothing left under it", () => {
      render(<DeleteConfirmationDialog {...brandProps} chartCount={0} />);

      expect(screen.getByText('This will remove "DMC" from your brands.')).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /^delete$/i })).toBeEnabled();
    });
  });

  describe("a supply", () => {
    const supplyProps = {
      ...defaultProps,
      title: "Delete DMC 310?",
      entityName: "DMC 310",
      entityType: "supply" as const,
      chartCount: 0,
    };

    it("says the projects that use it lose it too", () => {
      render(<DeleteConfirmationDialog {...supplyProps} />);

      expect(
        screen.getByText(
          'This will permanently delete "DMC 310" from your supply catalog, and from every project that uses it.',
        ),
      ).toBeInTheDocument();
      expect(screen.queryByText(/comes back/)).not.toBeInTheDocument();
    });

    it("says a colour from its maker's list comes back at the next update, but not on those projects", () => {
      render(<DeleteConfirmationDialog {...supplyProps} catalogueBrand="DMC" />);

      expect(
        screen.getByText(
          /every project that uses it\. It's on DMC's list, so it comes back at the next app update, but not on those projects\.$/,
        ),
      ).toBeInTheDocument();
    });
  });

  it("says a supply's stitches typed on parts go too, before saying it comes back", () => {
    render(
      <DeleteConfirmationDialog
        {...defaultProps}
        entityName="DMC 310"
        entityType="supply"
        catalogueBrand="DMC"
        usedByParts
        stitchesOnParts={680}
      />,
    );
    expect(
      screen.getByText(
        /every part it's ticked for\. The 680 stitches you typed for it there go too\. It's on DMC's list/,
      ),
    ).toBeInTheDocument();
  });

  it("keeps dialog open when onConfirm throws", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const onConfirm = vi.fn().mockRejectedValue(new Error("Network error"));
    render(
      <DeleteConfirmationDialog
        {...defaultProps}
        onOpenChange={onOpenChange}
        onConfirm={onConfirm}
      />,
    );
    await user.click(screen.getByRole("button", { name: /^delete$/i }));
    // Give the transition time to settle
    await vi.waitFor(() => {
      expect(onConfirm).toHaveBeenCalledTimes(1);
    });
    // onOpenChange should NOT have been called with false
    const closeCalls = onOpenChange.mock.calls.filter((args: unknown[]) => args[0] === false);
    expect(closeCalls).toHaveLength(0);
  });
});
