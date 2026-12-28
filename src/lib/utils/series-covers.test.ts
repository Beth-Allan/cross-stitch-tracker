import { describe, expect, it } from "vitest";
import { pickCoverCharts } from "./series-covers";

function chart(id: string, thumbnail: string | null) {
  return {
    id,
    coverThumbnailUrl: thumbnail,
    coverImageUrl: null,
    focalPointX: null,
    focalPointY: null,
  };
}

describe("pickCoverCharts", () => {
  it("stops at four, keeping the order it was given", () => {
    const charts = ["a", "b", "c", "d", "e"].map((id) => chart(id, `covers/${id}/t.webp`));

    expect(pickCoverCharts(charts).map((c) => c.id)).toEqual(["a", "b", "c", "d"]);
  });

  it("puts charts with a cover ahead of charts without one", () => {
    const charts = [
      chart("a", null),
      chart("b", null),
      chart("c", "covers/c/t.webp"),
      chart("d", null),
      chart("e", "covers/e/t.webp"),
    ];

    expect(pickCoverCharts(charts).map((c) => c.id)).toEqual(["c", "e", "a", "b"]);
  });
});
