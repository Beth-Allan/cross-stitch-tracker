import { barValues, render, screen } from "@/__tests__/test-utils";
import { describe, expect, it, vi } from "vitest";
import { GalleryCard } from "./gallery-card";
import { CAUGHT_UP, createMockGalleryCard, FOURTH_PART_IN } from "@/__tests__/mocks/factories";

// Mock next/link
vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    className,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
    [key: string]: unknown;
  }) => (
    <a href={href} className={className} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/actions/chart-actions", () => ({ setWantToStartNext: vi.fn() }));

const sal = {
  status: "IN_PROGRESS",
  statusGroup: "wip",
  progressPercent: 25,
} as const;

describe("GalleryCard", () => {
  describe("WIP card", () => {
    it("renders progress bar with correct width style", () => {
      const card = createMockGalleryCard({
        status: "IN_PROGRESS",
        statusGroup: "wip",
        stitchCount: 50000,
        stitchesCompleted: 15000,
        progressPercent: 30,
        threadColourCount: 42,
      });
      const { container } = render(<GalleryCard card={card} />);
      // Find the progress bar fill element
      const fills = container.querySelectorAll("[style]");
      const progressFill = Array.from(fills).find((el) =>
        (el as HTMLElement).style.width?.includes("30%"),
      );
      expect(progressFill).toBeTruthy();
    });

    it("renders stitch fraction text", () => {
      const card = createMockGalleryCard({
        status: "IN_PROGRESS",
        statusGroup: "wip",
        stitchCount: 50000,
        stitchesCompleted: 15000,
        progressPercent: 30,
        threadColourCount: 42,
      });
      render(<GalleryCard card={card} />);
      expect(screen.getByText(/15,000/)).toBeInTheDocument();
      expect(screen.getByText(/50,000/)).toBeInTheDocument();
    });

    it("renders supply summary", () => {
      const card = createMockGalleryCard({
        status: "IN_PROGRESS",
        statusGroup: "wip",
        threadColourCount: 42,
        beadTypeCount: 3,
        specialtyItemCount: 0,
      });
      render(<GalleryCard card={card} />);
      expect(screen.getByText(/42 colours/)).toBeInTheDocument();
      expect(screen.getByText(/3 bead types/)).toBeInTheDocument();
    });

    it("says how many parts are finished between the stitches and the colours", () => {
      const card = createMockGalleryCard({
        status: "IN_PROGRESS",
        statusGroup: "wip",
        partsLine: "2 of 12 parts finished",
      });
      render(<GalleryCard card={card} />);

      const line = screen.getByText("2 of 12 parts finished");
      expect(line.previousElementSibling).toHaveTextContent(/stitches$/);
      expect(line.nextElementSibling).toHaveTextContent(/colours$/);
    });

    it("has no parts line for a project without parts", () => {
      render(
        <GalleryCard card={createMockGalleryCard({ status: "IN_PROGRESS", statusGroup: "wip" })} />,
      );
      expect(screen.queryByText(/parts?\b/)).not.toBeInTheDocument();
    });

    it("does not render stitch count line (WIP shows fraction instead)", () => {
      const card = createMockGalleryCard({
        status: "IN_PROGRESS",
        statusGroup: "wip",
        stitchCount: 50000,
        stitchesCompleted: 15000,
        progressPercent: 30,
        threadColourCount: 42,
      });
      render(<GalleryCard card={card} />);
      // WIP cards should NOT show standalone stitch count text
      expect(screen.queryByText("50,000 stitches")).not.toBeInTheDocument();
    });
  });

  describe("a project that shares supplies", () => {
    const shared = createMockGalleryCard({
      designerName: "Sample Designer",
      sharedProjectsName: "Day of the Dead Trio",
    });

    it("names its shared projects under the designer, with the share icon", () => {
      render(<GalleryCard card={shared} namesSharedProjects />);

      const line = screen.getByText("Day of the Dead Trio").closest("p")!;
      expect(line.previousElementSibling).toHaveTextContent("Sample Designer");
      expect(line.querySelector("svg.lucide-link-2")).toBeInTheDocument();
    });

    it("has no such line when it shares with nothing", () => {
      const { container } = render(
        <GalleryCard card={{ ...shared, sharedProjectsName: null }} namesSharedProjects />,
      );

      expect(screen.queryByText(/shared projects/i)).not.toBeInTheDocument();
      expect(container.querySelector("svg.lucide-link-2")).toBeNull();
    });
  });

  describe("a SAL waiting for its next part", () => {
    it("says Caught up over a full bar, and a second bar for the whole design", () => {
      render(<GalleryCard card={createMockGalleryCard({ ...sal, partsOut: CAUGHT_UP })} />);
      expect(screen.getByText("Caught up")).toBeInTheDocument();
      expect(barValues()).toEqual(["100", "25"]);
      expect(screen.getByText("25% of the whole design")).toBeInTheDocument();
      // The two bars take the one bar's place, and its bare 25% goes with it
      expect(screen.queryByText("25%")).not.toBeInTheDocument();
    });

    it("measures the first bar against the parts that are out once a new one is in", () => {
      render(<GalleryCard card={createMockGalleryCard({ ...sal, partsOut: FOURTH_PART_IN })} />);
      expect(screen.queryByText("Caught up")).not.toBeInTheDocument();
      expect(screen.getByText("75% of the parts out")).toBeInTheDocument();
      expect(barValues()).toEqual(["75", "25"]);
    });
  });

  describe("Unstarted card", () => {
    it("renders KittingDots (check for Fabric text)", () => {
      const card = createMockGalleryCard({
        status: "UNSTARTED",
        statusGroup: "unstarted",
        fabricStatus: "needed",
        threadStatus: "needed",
        beadsStatus: "needed",
        specialtyStatus: "needed",
      });
      render(<GalleryCard card={card} />);
      expect(screen.getByText("Fabric")).toBeInTheDocument();
      expect(screen.getByText("Thread")).toBeInTheDocument();
    });

    it("renders stitch count for unstarted cards", () => {
      const card = createMockGalleryCard({
        status: "UNSTARTED",
        statusGroup: "unstarted",
        stitchCount: 25000,
      });
      render(<GalleryCard card={card} />);
      expect(screen.getByText(/25,000 stitches/)).toBeInTheDocument();
    });
  });

  describe("Finished card", () => {
    it("renders celebration border (violet for FINISHED)", () => {
      const card = createMockGalleryCard({
        status: "FINISHED",
        statusGroup: "finished",
        progressPercent: 100,
        finishDate: new Date("2026-03-15T12:00:00"),
      });
      const { container } = render(<GalleryCard card={card} />);
      const cardEl = container.firstChild as HTMLElement;
      expect(cardEl.className).toContain("border-violet-500");
    });

    it("renders 100% progress bar", () => {
      const card = createMockGalleryCard({
        status: "FINISHED",
        statusGroup: "finished",
        progressPercent: 100,
        finishDate: new Date("2026-03-15T12:00:00"),
      });
      render(<GalleryCard card={card} />);
      expect(screen.getByText("100%")).toBeInTheDocument();
    });

    it("renders finish date with Sparkles icon", () => {
      const card = createMockGalleryCard({
        status: "FINISHED",
        statusGroup: "finished",
        progressPercent: 100,
        finishDate: new Date("2026-03-15T12:00:00"),
      });
      render(<GalleryCard card={card} />);
      // "Finished" appears in both StatusBadge and date label, so use more specific match
      expect(screen.getByText(/Finished Mar/)).toBeInTheDocument();
      expect(screen.getByText(/Mar 15, 2026/)).toBeInTheDocument();
    });
  });

  describe("FFO card", () => {
    it("renders rose celebration border", () => {
      const card = createMockGalleryCard({
        status: "FFO",
        statusGroup: "finished",
        progressPercent: 100,
        ffoDate: new Date("2026-04-01T12:00:00"),
      });
      const { container } = render(<GalleryCard card={card} />);
      const cardEl = container.firstChild as HTMLElement;
      expect(cardEl.className).toContain("border-rose-500");
    });

    it("renders FFO date label", () => {
      const card = createMockGalleryCard({
        status: "FFO",
        statusGroup: "finished",
        progressPercent: 100,
        ffoDate: new Date("2026-04-01T12:00:00"),
      });
      render(<GalleryCard card={card} />);
      expect(screen.getByText(/FFO Apr/)).toBeInTheDocument();
      expect(screen.getByText(/Apr 1, 2026/)).toBeInTheDocument();
    });
  });

  describe("Common card elements", () => {
    it("renders project name as Link to /charts/{chartId}", () => {
      const card = createMockGalleryCard({
        chartId: "chart-abc",
        name: "Beautiful Sunset",
      });
      render(<GalleryCard card={card} />);
      const link = screen.getByRole("link", { name: "Beautiful Sunset" });
      expect(link).toBeInTheDocument();
      expect(link).toHaveAttribute("href", "/charts/chart-abc");
    });

    it("names the chart's series after its designer", () => {
      const card = createMockGalleryCard({
        designerName: "Jane Designer",
        seriesId: "series-1",
        seriesName: "Mini Bottles",
      });
      render(<GalleryCard card={card} />);
      expect(screen.getByText("Jane Designer (Mini Bottles series)")).toBeInTheDocument();
    });

    it("renders designer name", () => {
      const card = createMockGalleryCard({
        designerName: "Jane Designer",
      });
      render(<GalleryCard card={card} />);
      expect(screen.getByText("Jane Designer")).toBeInTheDocument();
    });

    it("renders genre tags with overflow pill for 5 genres", () => {
      const card = createMockGalleryCard({
        genres: ["Fantasy", "Landscape", "Animals", "Nature", "Flowers"],
      });
      render(<GalleryCard card={card} />);
      expect(screen.getByText("Fantasy")).toBeInTheDocument();
      expect(screen.getByText("Landscape")).toBeInTheDocument();
      expect(screen.getByText("Animals")).toBeInTheDocument();
      expect(screen.queryByText("Nature")).not.toBeInTheDocument();
      expect(screen.getByText("+2")).toBeInTheDocument();
    });

    it("renders CoverPlaceholder when no cover image", () => {
      const card = createMockGalleryCard({ coverImageUrl: null });
      const { container } = render(<GalleryCard card={card} />);
      // CoverPlaceholder has a Scissors icon (svg)
      const coverArea = container.querySelector(".aspect-\\[4\\/3\\]");
      expect(coverArea).toBeInTheDocument();
      const svg = coverArea?.querySelector("svg");
      expect(svg).toBeInTheDocument();
    });

    it("renders img tag when cover image exists", () => {
      const card = createMockGalleryCard({
        coverImageUrl: "https://example.com/image.jpg",
        name: "Test Chart",
      });
      const { container } = render(<GalleryCard card={card} />);
      // Image is inside aria-hidden Link, so use container query
      const img = container.querySelector('img[alt="Test Chart"]');
      expect(img).toBeInTheDocument();
      expect(img).toHaveAttribute("src", "https://example.com/image.jpg");
    });

    it("renders size badge in cover area", () => {
      const card = createMockGalleryCard({ sizeCategory: "BAP" });
      render(<GalleryCard card={card} />);
      expect(screen.getByText("BAP")).toBeInTheDocument();
    });

    it("uses combined transition for shadow and transform (not transition-all)", () => {
      const card = createMockGalleryCard();
      const { container } = render(<GalleryCard card={card} />);
      const cardEl = container.firstChild as HTMLElement;
      expect(cardEl.className).toContain("transition-[box-shadow,transform]");
      expect(cardEl.className).not.toContain("transition-all");
    });

    it("has aspect-[4/3] cover area", () => {
      const card = createMockGalleryCard();
      const { container } = render(<GalleryCard card={card} />);
      const coverArea = container.querySelector(".aspect-\\[4\\/3\\]");
      expect(coverArea).toBeInTheDocument();
    });

    it("non-celebration cards have border-border class", () => {
      const card = createMockGalleryCard({
        status: "UNSTARTED",
        statusGroup: "unstarted",
      });
      const { container } = render(<GalleryCard card={card} />);
      const cardEl = container.firstChild as HTMLElement;
      expect(cardEl.className).toContain("border");
      expect(cardEl.className).toContain("border-border");
    });

    it("applies motion-reduce:transform-none to card wrapper", () => {
      const card = createMockGalleryCard();
      const { container } = render(<GalleryCard card={card} />);
      const cardEl = container.firstChild as HTMLElement;
      expect(cardEl.className).toContain("motion-reduce:transform-none");
    });
  });

  describe("Digital copy indicator", () => {
    it("renders 'Digital copy' text when hasDigitalCopy is true", () => {
      const card = createMockGalleryCard({ hasDigitalCopy: true });
      render(<GalleryCard card={card} />);
      expect(screen.getByText("Digital copy")).toBeInTheDocument();
    });

    it("does not render 'Digital copy' text when hasDigitalCopy is false", () => {
      const card = createMockGalleryCard({ hasDigitalCopy: false });
      render(<GalleryCard card={card} />);
      expect(screen.queryByText("Digital copy")).not.toBeInTheDocument();
    });
  });

  describe("Focal point", () => {
    it("applies objectPosition style when focal point is provided", () => {
      const card = createMockGalleryCard({
        coverImageUrl: "https://example.com/image.jpg",
        name: "Focal Test",
        focalPointX: 0.3,
        focalPointY: 0.7,
      });
      const { container } = render(<GalleryCard card={card} />);
      // Image is inside aria-hidden Link, so use container query
      const img = container.querySelector('img[alt="Focal Test"]') as HTMLElement;
      expect(img).toHaveStyle({ objectPosition: "30% 70%" });
    });

    it("does not apply objectPosition when focal point is null", () => {
      const card = createMockGalleryCard({
        coverImageUrl: "https://example.com/image.jpg",
        name: "No Focal Test",
        focalPointX: null,
        focalPointY: null,
      });
      const { container } = render(<GalleryCard card={card} />);
      // Image is inside aria-hidden Link, so use container query
      const img = container.querySelector('img[alt="No Focal Test"]') as HTMLElement;
      expect(img.style.objectPosition).toBeFalsy();
    });
  });

  describe("Image link target (UX-02)", () => {
    it("image area is inside a link element pointing to /charts/{chartId}", () => {
      const card = createMockGalleryCard({
        chartId: "chart-img-link",
        coverImageUrl: "https://example.com/image.jpg",
        name: "Link Test",
      });
      const { container } = render(<GalleryCard card={card} />);
      const imageLinks = container.querySelectorAll('a[href="/charts/chart-img-link"]');
      // Should have 2 links: one wrapping image, one for name
      expect(imageLinks.length).toBe(2);
    });

    it("image link has tabIndex={-1} and aria-hidden to avoid duplicate tab stops", () => {
      const card = createMockGalleryCard({
        chartId: "chart-img-a11y",
        coverImageUrl: "https://example.com/image.jpg",
        name: "A11y Test",
      });
      const { container } = render(<GalleryCard card={card} />);
      const imageLinks = container.querySelectorAll('a[href="/charts/chart-img-a11y"]');
      // The image link (first one) should have tabIndex -1 and aria-hidden
      const imageLink = Array.from(imageLinks).find(
        (link) => link.getAttribute("tabindex") === "-1",
      );
      expect(imageLink).toBeTruthy();
      expect(imageLink?.getAttribute("aria-hidden")).toBe("true");
    });
  });
});

describe("GalleryCard — calendar-date convention", () => {
  it("shows the stored finish date, not the previous local day", () => {
    const card = createMockGalleryCard({
      status: "FINISHED",
      statusGroup: "finished",
      finishDate: new Date("2026-03-01T00:00:00.000Z"),
    });
    render(<GalleryCard card={card} />);

    expect(screen.getByText(/Finished Mar 1, 2026/)).toBeInTheDocument();
  });

  it("shows the stored FFO date, not the previous local day", () => {
    const card = createMockGalleryCard({
      status: "FFO",
      statusGroup: "finished",
      ffoDate: new Date("2026-04-01T00:00:00.000Z"),
    });
    render(<GalleryCard card={card} />);

    expect(screen.getByText(/FFO Apr 1, 2026/)).toBeInTheDocument();
  });

  describe("start-next star", () => {
    it.each([true, false])(
      "shows whether the chart is marked (%s), outside the card's links",
      (marked) => {
        render(<GalleryCard card={createMockGalleryCard({ wantToStartNext: marked })} />);

        const star = screen.getByRole("button", { name: "Want to start Test Project next" });
        expect(star).toHaveAttribute("aria-pressed", String(marked));
        expect(star.closest("a")).toBeNull();
      },
    );

    it.each([
      ["being stitched", { status: "IN_PROGRESS", statusGroup: "wip" }],
      ["finished", { status: "FINISHED", statusGroup: "finished" }],
      ["without a project", { projectId: null }],
    ] as const)("is not offered on a chart %s", (_case, overrides) => {
      render(<GalleryCard card={createMockGalleryCard({ ...overrides, wantToStartNext: true })} />);

      expect(screen.queryByRole("button", { name: /want to start/i })).toBeNull();
    });
  });

  describe("kit-up-first bag", () => {
    it.each([true, false])(
      "shows whether the chart is marked (%s), outside the card's links",
      (marked) => {
        render(
          <GalleryCard card={createMockGalleryCard({ canKitUpFirst: true, kitUpFirst: marked })} />,
        );

        const bag = screen.getByRole("button", { name: "Kit up Test Project first" });
        expect(bag).toHaveAttribute("aria-pressed", String(marked));
        expect(bag.closest("a")).toBeNull();
      },
    );

    it("is offered on a chart being stitched, where the star is not", () => {
      render(
        <GalleryCard
          card={createMockGalleryCard({
            status: "IN_PROGRESS",
            statusGroup: "wip",
            canKitUpFirst: true,
          })}
        />,
      );

      expect(screen.getByRole("button", { name: "Kit up Test Project first" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /want to start/i })).toBeNull();
    });

    it("is not offered on a chart with nothing left to kit", () => {
      render(<GalleryCard card={createMockGalleryCard({ canKitUpFirst: false })} />);

      expect(screen.queryByRole("button", { name: /kit up/i })).toBeNull();
    });
  });
});
