import { CAUGHT_UP, FOURTH_PART_IN } from "@/__tests__/mocks/factories";
import { render, screen } from "@/__tests__/test-utils";
import { describe, expect, it, vi } from "vitest";
import { SpotlightCard } from "./spotlight-card";
import type { SpotlightProject } from "@/types/dashboard";

// Mock next/link
vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    className,
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

// Mock LinkButton
vi.mock("@/components/ui/link-button", () => ({
  LinkButton: ({
    href,
    children,
    className,
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

// Mock Button
vi.mock("@/components/ui/button", () => ({
  Button: ({
    children,
    className,
    ...props
  }: {
    children: React.ReactNode;
    className?: string;
    variant?: string;
    [key: string]: unknown;
  }) => (
    <button className={className} {...props}>
      {children}
    </button>
  ),
}));

// Mock CoverPlaceholder
vi.mock("@/components/features/gallery/cover-placeholder", () => ({
  CoverPlaceholder: ({ status }: { status: string }) => (
    <div data-testid="cover-placeholder">{status}</div>
  ),
}));

// Mock server actions
vi.mock("@/lib/actions/dashboard-actions", () => ({
  getSpotlightProject: vi.fn(),
}));

vi.mock("@/lib/actions/storage/upload-actions", () => ({
  getPresignedImageUrls: vi.fn().mockResolvedValue({}),
}));

function createMockSpotlight(overrides?: Partial<SpotlightProject>): SpotlightProject {
  return {
    projectId: "proj-spotlight",
    chartId: "chart-spotlight",
    projectName: "Maritime Mystery SAL",
    designerName: "Long Dog Samplers",
    coverThumbnailUrl: null,
    coverImageUrl: null,
    focalPointX: null,
    focalPointY: null,
    status: "IN_PROGRESS",
    genres: ["Animals", "Sampler"],
    totalStitches: 34000,
    progressPercent: 42,
    partsLine: null,
    partsOut: null,
    ...overrides,
  } as SpotlightProject;
}

const barValues = () =>
  screen.queryAllByRole("progressbar").map((bar) => bar.getAttribute("aria-valuenow"));

describe("SpotlightCard", () => {
  describe("a SAL waiting for its next part", () => {
    it("says Caught up over a full bar, and a second bar for the whole design", () => {
      render(
        <SpotlightCard
          project={createMockSpotlight({
            status: "IN_PROGRESS",
            progressPercent: 25,
            partsOut: CAUGHT_UP,
          })}
          imageUrl={null}
        />,
      );
      expect(screen.getByText("Caught up")).toBeInTheDocument();
      expect(barValues()).toEqual(["100", "25"]);
      expect(screen.getByText("25% of the whole design")).toBeInTheDocument();
      // The two bars take the one bar's place, and its bare 25% goes with it
      expect(screen.queryByText("25%")).not.toBeInTheDocument();
    });

    it("measures the first bar against the parts that are out once a new one is in", () => {
      render(
        <SpotlightCard
          project={createMockSpotlight({
            status: "IN_PROGRESS",
            progressPercent: 25,
            partsOut: FOURTH_PART_IN,
          })}
          imageUrl={null}
        />,
      );
      expect(screen.queryByText("Caught up")).not.toBeInTheDocument();
      expect(screen.getByText("75% of the parts out")).toBeInTheDocument();
      expect(barValues()).toEqual(["75", "25"]);
    });
  });

  it("renders project name, designer name, and genre tags", () => {
    render(<SpotlightCard project={createMockSpotlight()} imageUrl={null} />);

    expect(screen.getByText("Maritime Mystery SAL")).toBeInTheDocument();
    expect(screen.getByText("Long Dog Samplers")).toBeInTheDocument();
    expect(screen.getByText("Animals")).toBeInTheDocument();
    expect(screen.getByText("Sampler")).toBeInTheDocument();
  });

  it("says how many parts are finished, and nothing for a project without parts", () => {
    const { unmount } = render(
      <SpotlightCard
        project={createMockSpotlight({ partsLine: "2 of 12 parts finished" })}
        imageUrl={null}
      />,
    );
    expect(screen.getByText("2 of 12 parts finished")).toBeInTheDocument();
    unmount();

    render(<SpotlightCard project={createMockSpotlight()} imageUrl={null} />);
    expect(screen.queryByText(/parts?\b/)).not.toBeInTheDocument();
  });

  it("renders 'Check It Out' link button", () => {
    render(<SpotlightCard project={createMockSpotlight()} imageUrl={null} />);

    expect(screen.getByText("Check It Out")).toBeInTheDocument();
  });

  it("renders 'Shuffle Spotlight' button", () => {
    render(<SpotlightCard project={createMockSpotlight()} imageUrl={null} />);

    expect(screen.getByText("Shuffle Spotlight")).toBeInTheDocument();
  });

  it("renders both buttons with matching padding and font-semibold", () => {
    render(<SpotlightCard project={createMockSpotlight()} imageUrl={null} />);

    const checkItOut = screen.getByText("Check It Out").closest("a");
    const shuffle = screen.getByText("Shuffle Spotlight").closest("button");

    expect(checkItOut?.className).toContain("px-5");
    expect(checkItOut?.className).toContain("py-2.5");
    expect(checkItOut?.className).toContain("font-semibold");
    expect(shuffle?.className).toContain("px-5");
    expect(shuffle?.className).toContain("py-2.5");
    expect(shuffle?.className).toContain("font-semibold");
  });

  it("renders both buttons with rounded-xl", () => {
    render(<SpotlightCard project={createMockSpotlight()} imageUrl={null} />);

    const checkItOut = screen.getByText("Check It Out").closest("a");
    const shuffle = screen.getByText("Shuffle Spotlight").closest("button");

    expect(checkItOut?.className).toContain("rounded-xl");
    expect(shuffle?.className).toContain("rounded-xl");
  });

  it("constrains grid max-height to 300px", () => {
    const { container } = render(
      <SpotlightCard project={createMockSpotlight()} imageUrl="https://example.com/thumb.jpg" />,
    );

    const grid = container.querySelector(".grid");
    expect(grid?.className).toContain("max-h-[300px]");
  });

  it("uses fixed 320px image column on md breakpoint", () => {
    const { container } = render(
      <SpotlightCard project={createMockSpotlight()} imageUrl="https://example.com/thumb.jpg" />,
    );

    const grid = container.querySelector(".grid");
    expect(grid?.className).toContain("md:grid-cols-[320px_1fr]");
  });

  it("renders both buttons with h-auto for consistent content-based sizing", () => {
    render(<SpotlightCard project={createMockSpotlight()} imageUrl={null} />);

    const checkItOut = screen.getByText("Check It Out").closest("a");
    const shuffle = screen.getByText("Shuffle Spotlight").closest("button");

    expect(checkItOut?.className).toContain("h-auto");
    expect(shuffle?.className).toContain("h-auto");
  });

  it("does not contain hardcoded emerald classes on Check It Out button", () => {
    render(<SpotlightCard project={createMockSpotlight()} imageUrl={null} />);

    const checkItOut = screen.getByText("Check It Out").closest("a");
    expect(checkItOut?.className).not.toContain("bg-emerald");
  });

  it("does not render designer name span when designerName is null", () => {
    render(<SpotlightCard project={createMockSpotlight({ designerName: null })} imageUrl={null} />);

    expect(screen.queryByText("Long Dog Samplers")).not.toBeInTheDocument();
    expect(screen.getByText("Maritime Mystery SAL")).toBeInTheDocument();
  });

  it("returns null when project is null", () => {
    const { container } = render(<SpotlightCard project={null} imageUrl={null} />);

    expect(container.innerHTML).toBe("");
  });

  describe("Focal point", () => {
    it("applies objectPosition style to cover image when focal point is set", () => {
      render(
        <SpotlightCard
          project={createMockSpotlight({ focalPointX: 0.25, focalPointY: 0.75 })}
          imageUrl="https://example.com/cover.jpg"
        />,
      );

      const img = screen.getByRole("img", { name: "Maritime Mystery SAL" });
      expect(img).toHaveStyle({ objectPosition: "25% 75%" });
    });

    it("does not apply objectPosition when focal point is null", () => {
      render(
        <SpotlightCard
          project={createMockSpotlight({ focalPointX: null, focalPointY: null })}
          imageUrl="https://example.com/cover.jpg"
        />,
      );

      const img = screen.getByRole("img", { name: "Maritime Mystery SAL" });
      expect(img.style.objectPosition).toBeFalsy();
    });
  });
});
