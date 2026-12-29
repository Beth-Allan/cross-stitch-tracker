import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor, userEvent } from "@/__tests__/test-utils";
import { createMockSeriesWithStats } from "@/__tests__/mocks";
import { SeriesFormModal } from "./series-form-modal";

const mockCreateSeries = vi.fn();
const mockUpdateSeries = vi.fn();
vi.mock("@/lib/actions/series-actions", () => ({
  createSeries: (...args: unknown[]) => mockCreateSeries(...args),
  updateSeries: (...args: unknown[]) => mockUpdateSeries(...args),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const mockOnOpenChange = vi.fn();

const SAVED_SERIES = createMockSeriesWithStats({
  id: "s1",
  name: "Mirabilia Fairies",
  totalCount: 15,
  notes: "Beautiful fairy designs",
});

function renderModal(overrides?: { open?: boolean }) {
  return render(<SeriesFormModal open={overrides?.open ?? true} onOpenChange={mockOnOpenChange} />);
}

function editModal(series = SAVED_SERIES) {
  return <SeriesFormModal open onOpenChange={mockOnOpenChange} series={series} />;
}

describe("SeriesFormModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders Name field (required), Total Count, and Notes fields", () => {
    renderModal();

    expect(screen.getByLabelText(/name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/total count/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/notes/i)).toBeInTheDocument();
  });

  it("shows 'Series name is required' error when submitting with empty name", async () => {
    const user = userEvent.setup();
    renderModal();

    const nameInput = screen.getByLabelText(/name/i);
    await user.clear(nameInput);
    await user.click(screen.getByRole("button", { name: /create series/i }));

    await waitFor(() => {
      expect(screen.getByText("Series name is required")).toBeInTheDocument();
    });
  });

  it("says a total count is too big beside its box, sending nothing", async () => {
    const user = userEvent.setup();
    renderModal();

    await user.type(screen.getByLabelText(/name/i), "Mini Bottles");
    await user.type(screen.getByLabelText(/total count/i), "2147483648");
    await user.click(screen.getByRole("button", { name: /create series/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Total count is too big to save. The largest number it can hold is 2,147,483,647.",
    );
    expect(mockCreateSeries).not.toHaveBeenCalled();
  });

  it("stops the name at the length the server takes", () => {
    renderModal();

    expect(screen.getByLabelText(/name/i)).toHaveAttribute("maxlength", "200");
  });

  it("successful createSeries shows 'Series created' toast and closes modal", async () => {
    const { toast } = await import("sonner");
    mockCreateSeries.mockResolvedValue({ success: true, series: { id: "s1" } });

    const user = userEvent.setup();
    renderModal();

    await user.type(screen.getByLabelText(/name/i), "Mini Bottles");
    await user.click(screen.getByRole("button", { name: /create series/i }));

    await waitFor(() => {
      expect(mockCreateSeries).toHaveBeenCalledWith({
        name: "Mini Bottles",
        totalCount: null,
        notes: "",
      });
    });

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith("Series created");
    });

    expect(mockOnOpenChange).toHaveBeenCalledWith(false);
  });

  it("duplicate name error shows inline error from server response", async () => {
    mockCreateSeries.mockResolvedValue({
      success: false,
      error: "A series with that name already exists",
    });

    const user = userEvent.setup();
    renderModal();

    await user.type(screen.getByLabelText(/name/i), "Mini Bottles");
    await user.click(screen.getByRole("button", { name: /create series/i }));

    await waitFor(() => {
      expect(screen.getByText("A series with that name already exists")).toBeInTheDocument();
    });
  });

  it("generic server error shows toast with fallback message", async () => {
    const { toast } = await import("sonner");
    mockCreateSeries.mockResolvedValue({
      success: false,
      error: "Database error",
    });

    const user = userEvent.setup();
    renderModal();

    await user.type(screen.getByLabelText(/name/i), "Mini Bottles");
    await user.click(screen.getByRole("button", { name: /create series/i }));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("Couldn't create series. Please try again.");
    });
  });

  describe("editing a saved series", () => {
    it("opens with what is saved, and saves every change", async () => {
      const { toast } = await import("sonner");
      mockUpdateSeries.mockResolvedValue({ success: true, series: {} });
      const user = userEvent.setup();
      render(editModal());

      expect(screen.getByRole("heading", { name: "Edit Series" })).toBeInTheDocument();
      const name = screen.getByLabelText(/name/i);
      const total = screen.getByLabelText(/total count/i);
      const notes = screen.getByLabelText(/notes/i);
      expect(name).toHaveValue("Mirabilia Fairies");
      expect(total).toHaveValue(15);
      expect(notes).toHaveValue("Beautiful fairy designs");

      await user.clear(name);
      await user.type(name, "Mirabilia Mermaids");
      await user.clear(total);
      await user.type(total, "12");
      await user.clear(notes);
      await user.type(notes, "Two retired");
      await user.click(screen.getByRole("button", { name: "Save Changes" }));

      await waitFor(() => {
        expect(mockUpdateSeries).toHaveBeenCalledWith("s1", {
          name: "Mirabilia Mermaids",
          totalCount: 12,
          notes: "Two retired",
        });
      });
      expect(mockCreateSeries).not.toHaveBeenCalled();
      await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Series updated"));
      expect(mockOnOpenChange).toHaveBeenCalledWith(false);
    });

    it("can take the total and the notes away", async () => {
      mockUpdateSeries.mockResolvedValue({ success: true, series: {} });
      const user = userEvent.setup();
      render(editModal());

      await user.clear(screen.getByLabelText(/total count/i));
      await user.clear(screen.getByLabelText(/notes/i));
      await user.click(screen.getByRole("button", { name: "Save Changes" }));

      await waitFor(() => {
        expect(mockUpdateSeries).toHaveBeenCalledWith("s1", {
          name: "Mirabilia Fairies",
          totalCount: null,
          notes: "",
        });
      });
    });

    it("keeps what was typed when the page behind it refreshes", async () => {
      const user = userEvent.setup();
      const { rerender } = render(editModal());

      const notes = screen.getByLabelText(/notes/i);
      await user.clear(notes);
      await user.type(notes, "Half typed");
      rerender(editModal({ ...SAVED_SERIES }));

      expect(screen.getByLabelText(/notes/i)).toHaveValue("Half typed");
    });

    it("says beside the name that another series has it, and stays open", async () => {
      mockUpdateSeries.mockResolvedValue({
        success: false,
        error: "A series with that name already exists",
      });
      const user = userEvent.setup();
      render(editModal());

      await user.click(screen.getByRole("button", { name: "Save Changes" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "A series with that name already exists",
      );
      expect(mockOnOpenChange).not.toHaveBeenCalled();
    });

    it("says so when the save fails, and stays open", async () => {
      const { toast } = await import("sonner");
      vi.spyOn(console, "error").mockImplementationOnce(() => {});
      mockUpdateSeries.mockRejectedValue(new Error("offline"));
      const user = userEvent.setup();
      render(editModal());

      await user.click(screen.getByRole("button", { name: "Save Changes" }));

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith("Couldn't update series. Please try again.");
      });
      expect(mockOnOpenChange).not.toHaveBeenCalled();
    });

    it("stays open while it saves, so a refusal is never missed", async () => {
      let answer: (result: { success: false; error: string }) => void = () => {};
      mockUpdateSeries.mockReturnValue(new Promise((resolve) => (answer = resolve)));
      const user = userEvent.setup();
      render(editModal());

      await user.click(screen.getByRole("button", { name: "Save Changes" }));
      await screen.findByRole("button", { name: "Saving..." });
      await user.keyboard("{Escape}");
      expect(mockOnOpenChange).not.toHaveBeenCalled();

      answer({ success: false, error: "A series with that name already exists" });
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "A series with that name already exists",
      );
      await user.keyboard("{Escape}");
      expect(mockOnOpenChange).toHaveBeenCalledWith(false);
    });
  });
});
