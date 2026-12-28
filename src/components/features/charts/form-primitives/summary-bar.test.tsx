import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, userEvent } from "@/__tests__/test-utils";
import { SummaryBar } from "./summary-bar";

describe("SummaryBar", () => {
  const defaultProps = {
    name: "Woodland Sampler",
    designerName: "Ink Circles" as string | null,
    statusLabel: "Kitting",
    stitchCount: 54800,
    isEstimated: false,
    coloursTotal: 0,
    onStitchCountChange: vi.fn(),
    onDetailsClick: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders chart name in tokens when provided", () => {
    render(<SummaryBar {...defaultProps} />);
    expect(screen.getByText(/Woodland Sampler/)).toBeInTheDocument();
  });

  it("renders designer name in tokens when provided", () => {
    render(<SummaryBar {...defaultProps} />);
    expect(screen.getByText(/Ink Circles/)).toBeInTheDocument();
  });

  it("renders status label in tokens", () => {
    render(<SummaryBar {...defaultProps} />);
    expect(screen.getByText(/Kitting/)).toBeInTheDocument();
  });

  it("renders formatted stitch count when > 0", () => {
    render(<SummaryBar {...defaultProps} />);
    expect(screen.getByText(/54,800 stitches/)).toBeInTheDocument();
  });

  it("omits stitch count token when stitchCount is 0", () => {
    render(<SummaryBar {...defaultProps} stitchCount={0} />);
    expect(screen.queryByText(/stitches/)).not.toBeInTheDocument();
  });

  it("omits designer name token when designerName is null", () => {
    render(<SummaryBar {...defaultProps} designerName={null} />);
    const tokenText = screen.getByRole("banner").textContent;
    expect(tokenText).not.toContain("Ink Circles");
  });

  it("tokens are joined with middle dot separator", () => {
    render(<SummaryBar {...defaultProps} />);
    const tokenText = screen.getByRole("banner").textContent;
    // Check the dot separator exists between tokens
    expect(tokenText).toContain(" · ");
  });

  it('renders "Details" link with ArrowLeft icon', () => {
    render(<SummaryBar {...defaultProps} />);
    const detailsButton = screen.getByRole("button", {
      name: /return to form details/i,
    });
    expect(detailsButton).toBeInTheDocument();
    expect(detailsButton).toHaveTextContent("Details");
  });

  it('clicking "Details" calls onDetailsClick callback', async () => {
    const user = userEvent.setup();
    const onDetailsClick = vi.fn();
    render(<SummaryBar {...defaultProps} onDetailsClick={onDetailsClick} />);

    await user.click(screen.getByRole("button", { name: /return to form details/i }));
    expect(onDetailsClick).toHaveBeenCalledOnce();
  });

  it('has role="banner" and aria-label="Project summary"', () => {
    render(<SummaryBar {...defaultProps} />);
    const banner = screen.getByRole("banner", { name: /project summary/i });
    expect(banner).toBeInTheDocument();
  });

  it('"Details" link has aria-label="Return to form details"', () => {
    render(<SummaryBar {...defaultProps} />);
    const detailsButton = screen.getByLabelText("Return to form details");
    expect(detailsButton).toBeInTheDocument();
  });

  describe("the stitch count", () => {
    const useTotal = () => screen.queryByRole("button", { name: /use colours' total/i });

    it("says when the count is only width × height", () => {
      const { rerender } = render(<SummaryBar {...defaultProps} isEstimated />);
      expect(screen.getByText("(estimated)")).toBeInTheDocument();

      rerender(<SummaryBar {...defaultProps} />);
      expect(screen.queryByText("(estimated)")).not.toBeInTheDocument();
    });

    it("takes a number typed in its place", async () => {
      const user = userEvent.setup();
      render(<SummaryBar {...defaultProps} />);

      await user.click(screen.getByRole("button", { name: /^stitch count/i }));
      await user.clear(screen.getByRole("spinbutton", { name: /stitch count/i }));
      await user.keyboard("18432{Enter}");

      expect(defaultProps.onStitchCountChange).toHaveBeenCalledExactlyOnceWith(18432);
    });

    it("leaves an estimate an estimate when its box is opened and closed untouched", async () => {
      const user = userEvent.setup();
      render(<SummaryBar {...defaultProps} isEstimated />);

      await user.click(screen.getByRole("button", { name: /^stitch count/i }));
      await user.keyboard("{Enter}");

      expect(defaultProps.onStitchCountChange).not.toHaveBeenCalled();
    });

    it("takes a typed number that equals the estimate, making it the entered count", async () => {
      const user = userEvent.setup();
      render(<SummaryBar {...defaultProps} stitchCount={15000} isEstimated />);

      await user.click(screen.getByRole("button", { name: /^stitch count/i }));
      await user.clear(screen.getByRole("spinbutton", { name: /stitch count/i }));
      await user.keyboard("15000{Enter}");

      expect(defaultProps.onStitchCountChange).toHaveBeenCalledExactlyOnceWith(15000);
    });

    it("offers a place to enter a count when there is none", () => {
      render(<SummaryBar {...defaultProps} stitchCount={0} />);
      expect(screen.getByText("Add stitch count")).toBeInTheDocument();
    });

    it("one click makes the colours' total the count", async () => {
      const user = userEvent.setup();
      render(<SummaryBar {...defaultProps} isEstimated coloursTotal={18432} />);

      await user.click(screen.getByRole("button", { name: "Use colours' total: 18,432" }));

      expect(defaultProps.onStitchCountChange).toHaveBeenCalledExactlyOnceWith(18432);
    });

    it("stops offering the total once it is the count, and offers it again when a colour moves it", () => {
      const { rerender } = render(
        <SummaryBar {...defaultProps} stitchCount={18432} coloursTotal={18432} />,
      );
      expect(useTotal()).not.toBeInTheDocument();

      rerender(<SummaryBar {...defaultProps} stitchCount={18432} coloursTotal={18500} />);
      expect(useTotal()).toHaveTextContent("18,500");
    });

    it("still offers a total that happens to equal the estimate", () => {
      render(<SummaryBar {...defaultProps} stitchCount={15000} isEstimated coloursTotal={15000} />);
      expect(useTotal()).toBeInTheDocument();
    });

    it("offers no total while no colour has stitches", () => {
      render(<SummaryBar {...defaultProps} isEstimated coloursTotal={0} />);
      expect(useTotal()).not.toBeInTheDocument();
    });
  });
});
