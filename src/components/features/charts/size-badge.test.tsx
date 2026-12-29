import { describe, expect, it } from "vitest";
import { render, screen } from "@/__tests__/test-utils";
import { createMockTotal } from "@/__tests__/mocks";
import { chartTotal } from "@/lib/utils/size-category";
import { SizeBadge } from "./size-badge";

describe("SizeBadge", () => {
  it('renders "Mini" for small stitch count', () => {
    render(<SizeBadge total={createMockTotal(500)} />);
    expect(screen.getByText("Mini")).toBeInTheDocument();
  });
  it('renders "BAP" for 50000+ stitches', () => {
    render(<SizeBadge total={createMockTotal(50000)} />);
    expect(screen.getByText("BAP")).toBeInTheDocument();
  });
  it('renders "Medium" for 10000 stitches', () => {
    render(<SizeBadge total={createMockTotal(10000)} />);
    expect(screen.getByText("Medium")).toBeInTheDocument();
  });
  it("renders nothing when stitch count is 0", () => {
    const { container } = render(<SizeBadge total={createMockTotal(0)} />);
    expect(container.textContent).toBe("");
  });
  it("renders nothing while the total is only so far", () => {
    const { container } = render(<SizeBadge total={createMockTotal(3000, { soFar: true })} />);
    expect(container.textContent).toBe("");
  });
  it("calculates from dimensions when stitchCount is 0", () => {
    render(
      <SizeBadge
        total={chartTotal({ stitchCount: 0, stitchesWide: 200, stitchesHigh: 200 }, null)}
      />,
    );
    expect(screen.getByText("Large")).toBeInTheDocument(); // 200*200 = 40000
  });
});
