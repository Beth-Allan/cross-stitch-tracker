import { describe, expect, it } from "vitest";
import { CAUGHT_UP, FOURTH_PART_IN } from "@/__tests__/mocks/factories";
import { render, screen } from "@/__tests__/test-utils";
import { BucketProjectRow } from "./bucket-project-row";
import type { BucketProject } from "@/types/dashboard";

const baseBucketProject = {
  projectId: "proj-1",
  chartId: "chart-1",
  projectName: "Summer Garden",
  designerName: "Designer A",
  coverThumbnailUrl: null,
  status: "IN_PROGRESS",
  progressPercent: 45,
  totalStitches: 10000,
  stitchesCompleted: 4500,
  lastSessionDate: new Date("2026-05-15"),
  stitchingDays: 12,
  partsLine: null,
  partsOut: null,
  focalPointX: null,
  focalPointY: null,
} as BucketProject;

const barValues = () =>
  screen.queryAllByRole("progressbar").map((bar) => bar.getAttribute("aria-valuenow"));

describe("BucketProjectRow", () => {
  describe("a SAL waiting for its next part", () => {
    const sal = { ...baseBucketProject, progressPercent: 25 };

    // Twice each: a phone hides the bars, and says it in a line under the name
    it("says Caught up over a full bar, and a second bar for the whole design", () => {
      render(
        <BucketProjectRow
          project={{ ...sal, partsOut: CAUGHT_UP }}
          imageUrl={null}
          bucketId="0-25"
        />,
      );
      expect(screen.getAllByText("Caught up")).toHaveLength(2);
      expect(barValues()).toEqual(["100", "25"]);
      expect(screen.getByText(/25% of the whole design/)).toBeInTheDocument();
    });

    it("measures the first bar against the parts that are out once a new one is in", () => {
      render(
        <BucketProjectRow
          project={{ ...sal, partsOut: FOURTH_PART_IN }}
          imageUrl={null}
          bucketId="0-25"
        />,
      );
      expect(screen.queryByText("Caught up")).not.toBeInTheDocument();
      expect(screen.getAllByText("75% of the parts out")).toHaveLength(2);
      expect(barValues()).toEqual(["75", "25"]);
    });

    // A SAL with no size of its own has no percentage, so it is listed as not started
    it("says Caught up among the unstarted, with one bar where the whole design is not known", () => {
      render(
        <BucketProjectRow
          project={{
            ...sal,
            progressPercent: 0,
            partsOut: { ...CAUGHT_UP, wholePercent: null },
          }}
          imageUrl={null}
          bucketId="unstarted"
        />,
      );
      expect(screen.getAllByText("Caught up")).toHaveLength(2);
      expect(barValues()).toEqual(["100"]);
      expect(screen.queryByText(/whole design/)).not.toBeInTheDocument();
    });
  });

  it("says how many parts are finished, and nothing for a project without parts", () => {
    const { rerender } = render(
      <BucketProjectRow
        project={{ ...baseBucketProject, partsLine: "2 of 12 parts finished" }}
        imageUrl={null}
        bucketId="25-50"
      />,
    );
    expect(screen.getByText("2 of 12 parts finished")).toBeInTheDocument();

    rerender(<BucketProjectRow project={baseBucketProject} imageUrl={null} bucketId="25-50" />);
    expect(screen.queryByText(/parts?\b/)).not.toBeInTheDocument();
  });

  describe("focal point styling (UX-09)", () => {
    it("applies objectPosition style when focalPointX/Y are provided", () => {
      const project: BucketProject = {
        ...baseBucketProject,
        coverThumbnailUrl: "https://example.com/cover.jpg",
        focalPointX: 0.3,
        focalPointY: 0.7,
      };

      render(
        <BucketProjectRow
          project={project}
          imageUrl="https://example.com/cover.jpg"
          bucketId="25-50"
        />,
      );

      const img = screen.getByAltText("Summer Garden");
      expect(img.style.objectPosition).toBe("30% 70%");
    });

    it("does not apply objectPosition style when focalPointX/Y are null", () => {
      const project: BucketProject = {
        ...baseBucketProject,
        coverThumbnailUrl: "https://example.com/cover.jpg",
        focalPointX: null,
        focalPointY: null,
      };

      render(
        <BucketProjectRow
          project={project}
          imageUrl="https://example.com/cover.jpg"
          bucketId="25-50"
        />,
      );

      const img = screen.getByAltText("Summer Garden");
      expect(img.style.objectPosition).toBe("");
    });
  });

  it("renders project name", () => {
    render(<BucketProjectRow project={baseBucketProject} imageUrl={null} bucketId="25-50" />);
    expect(screen.getByText("Summer Garden")).toBeInTheDocument();
  });

  it("shows cover placeholder when no image URL", () => {
    render(<BucketProjectRow project={baseBucketProject} imageUrl={null} bucketId="25-50" />);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
