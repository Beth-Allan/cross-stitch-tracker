import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@/__tests__/test-utils";
import { StitchCountFields } from "./stitch-count-fields";

const defaultProps = {
  stitchesWide: 200,
  stitchesHigh: 300,
  stitchCount: 0,
  startingStitches: 0,
  project: null,
  onWidthChange: vi.fn(),
  onHeightChange: vi.fn(),
  onCountChange: vi.fn(),
  onStartingChange: vi.fn(),
};

describe("StitchCountFields", () => {
  describe("basic rendering", () => {
    it("renders dimension inputs", () => {
      render(<StitchCountFields {...defaultProps} />);

      expect(screen.getByLabelText(/dimensions/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/height/i)).toBeInTheDocument();
    });

    it("renders stitch count input", () => {
      render(<StitchCountFields {...defaultProps} />);

      expect(screen.getByLabelText(/total stitch count/i)).toBeInTheDocument();
    });

    it("shows size category badge when effective count > 0", () => {
      render(<StitchCountFields {...defaultProps} stitchesWide={200} stitchesHigh={300} />);

      // 200 * 300 = 60000, which should be a BAP
      expect(screen.getByText(/bap/i)).toBeInTheDocument();
    });
  });

  describe("a project with parts", () => {
    const part = (stitchCount: number | null) => ({
      stitchCount,
      stitchesWide: null,
      stitchesHigh: null,
    });
    const countBox = () => screen.getByLabelText(/total stitch count/i);

    it("shows the parts' sum in the empty count box once every part is in and counted", () => {
      render(
        <StitchCountFields
          {...defaultProps}
          project={{ partsExpected: 2, parts: [part(6000), part(6400)] }}
        />,
      );

      expect(countBox()).toHaveAttribute("placeholder", "12,400");
      expect(screen.getByText(/added up from the parts/i)).toBeInTheDocument();
      expect(screen.queryByText(/auto-calculated from/i)).not.toBeInTheDocument();
      expect(screen.getByText("Medium")).toBeInTheDocument();
    });

    it("stays with width × height while a part is still to come", () => {
      render(
        <StitchCountFields {...defaultProps} project={{ partsExpected: 3, parts: [part(6000)] }} />,
      );

      expect(countBox()).toHaveAttribute("placeholder", "60,000");
      expect(screen.getByText(/auto-calculated from 200 × 300/i)).toBeInTheDocument();
    });

    it("stays with width × height while a part has only a width and height", () => {
      const frame = { stitchCount: null, stitchesWide: 200, stitchesHigh: 300 };
      render(
        <StitchCountFields
          {...defaultProps}
          project={{ partsExpected: 2, parts: [frame, part(5000)] }}
        />,
      );

      expect(countBox()).toHaveAttribute("placeholder", "60,000");
      expect(screen.getByText(/auto-calculated from 200 × 300/i)).toBeInTheDocument();
      expect(screen.queryByText(/added up from the parts/i)).not.toBeInTheDocument();
    });

    it("says nothing of the parts once she types a count of her own", () => {
      render(
        <StitchCountFields
          {...defaultProps}
          stitchCount={10000}
          project={{ partsExpected: null, parts: [part(6000), part(6400)] }}
        />,
      );

      expect(screen.queryByText(/added up from the parts/i)).not.toBeInTheDocument();
    });
  });

  describe("supply stitch total hint", () => {
    it("does not render supply hint when supplyStitchTotal is undefined", () => {
      render(<StitchCountFields {...defaultProps} />);

      expect(screen.queryByText(/supply total/i)).toBeNull();
    });

    it("does not render supply hint when supplyStitchTotal is 0", () => {
      render(<StitchCountFields {...defaultProps} supplyStitchTotal={0} />);

      expect(screen.queryByText(/supply total/i)).toBeNull();
    });

    it("renders supply total with formatted number", () => {
      render(<StitchCountFields {...defaultProps} supplyStitchTotal={1500} />);

      expect(screen.getByText("Supply total: 1,500 stitches")).toBeInTheDocument();
    });

    it("hint element has correct id for aria-describedby", () => {
      const { container } = render(<StitchCountFields {...defaultProps} supplyStitchTotal={500} />);

      const hintEl = container.querySelector("#stitch-count-supply-hint");
      expect(hintEl).toBeTruthy();
      expect(hintEl).toHaveTextContent("Supply total: 500 stitches");
    });

    it("stitch count input aria-describedby includes supply hint when total > 0", () => {
      render(<StitchCountFields {...defaultProps} supplyStitchTotal={1500} />);

      const input = screen.getByLabelText(/total stitch count/i);
      expect(input.getAttribute("aria-describedby")).toContain("stitch-count-supply-hint");
    });

    it("stitch count input aria-describedby does not include supply hint when total is 0", () => {
      render(<StitchCountFields {...defaultProps} supplyStitchTotal={0} />);

      const input = screen.getByLabelText(/total stitch count/i);
      const describedBy = input.getAttribute("aria-describedby") ?? "";
      expect(describedBy).not.toContain("stitch-count-supply-hint");
    });
  });
});

describe("StitchCountFields — both dimensions refused", () => {
  it("shows both reasons, since one line serves both boxes", () => {
    render(
      <StitchCountFields
        {...defaultProps}
        errors={{ stitchesWide: "Width is wrong.", stitchesHigh: "Height is wrong." }}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Width is wrong. Height is wrong.");
  });
});

describe("StitchCountFields — supply total failed to load", () => {
  const props = {
    stitchesWide: 100,
    stitchesHigh: 100,
    stitchCount: 10000,
    startingStitches: 0,
    project: null,
    onWidthChange: vi.fn(),
    onHeightChange: vi.fn(),
    onCountChange: vi.fn(),
    onStartingChange: vi.fn(),
  };

  it("says the supply total could not load rather than silently showing nothing", () => {
    render(<StitchCountFields {...props} supplyStitchTotal={null} />);

    expect(screen.getByText(/supply total couldn't load/i)).toBeInTheDocument();
  });

  it("stays silent when the project genuinely has no supplies", () => {
    render(<StitchCountFields {...props} supplyStitchTotal={0} />);

    expect(screen.queryByText(/supply total couldn't load/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/supply total:/i)).not.toBeInTheDocument();
  });
});
