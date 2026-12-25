import { describe, expect, it } from "vitest";
import { containedPictureBox, getObjectPositionStyle } from "./focal-point";

describe("getObjectPositionStyle", () => {
  it("converts 0.3, 0.7 to '30% 70%'", () => {
    expect(getObjectPositionStyle(0.3, 0.7)).toEqual({
      objectPosition: "30% 70%",
    });
  });

  it("converts 0, 0 to '0% 0%'", () => {
    expect(getObjectPositionStyle(0, 0)).toEqual({
      objectPosition: "0% 0%",
    });
  });

  it("converts 1, 1 to '100% 100%'", () => {
    expect(getObjectPositionStyle(1, 1)).toEqual({
      objectPosition: "100% 100%",
    });
  });

  it("converts 0.5, 0.5 to '50% 50%'", () => {
    expect(getObjectPositionStyle(0.5, 0.5)).toEqual({
      objectPosition: "50% 50%",
    });
  });

  it("returns undefined when both are null", () => {
    expect(getObjectPositionStyle(null, null)).toBeUndefined();
  });

  it("returns undefined when x is null and y is a number", () => {
    expect(getObjectPositionStyle(null, 0.5)).toBeUndefined();
  });

  it("returns undefined when x is a number and y is null", () => {
    expect(getObjectPositionStyle(0.5, null)).toBeUndefined();
  });

  it("returns undefined when both are undefined", () => {
    expect(getObjectPositionStyle(undefined, undefined)).toBeUndefined();
  });
});

describe("containedPictureBox", () => {
  it.each([
    {
      cover: "a tall cover, with banner either side",
      picture: { width: 400, height: 800 },
      box: { left: 352, top: 0, width: 96, height: 192 },
    },
    {
      cover: "a cover wider than the banner, with banner above and below",
      picture: { width: 1600, height: 200 },
      box: { left: 0, top: 46, width: 800, height: 100 },
    },
    {
      cover: "a cover the banner's own shape",
      picture: { width: 1600, height: 384 },
      box: { left: 0, top: 0, width: 800, height: 192 },
    },
  ])("finds where an 800 x 192 banner draws $cover", ({ picture, box }) => {
    expect(containedPictureBox({ width: 800, height: 192 }, picture)).toEqual(box);
  });

  it("has no answer for a picture that has not loaded", () => {
    expect(containedPictureBox({ width: 800, height: 192 }, { width: 0, height: 0 })).toBeNull();
  });
});
