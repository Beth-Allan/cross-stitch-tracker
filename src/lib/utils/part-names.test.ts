import { describe, it, expect } from "vitest";
import { guessPartFiles, nextPartName, patternName } from "./part-names";

describe("patternName", () => {
  it("names months in order from the starting month, and wraps past December", () => {
    expect([0, 1, 2, 3].map((i) => patternName("Months", i, "November"))).toEqual([
      "November",
      "December",
      "January",
      "February",
    ]);
  });

  it("numbers parts from 1", () => {
    expect([0, 1, 2].map((i) => patternName("Part 1, 2, 3", i, "January"))).toEqual([
      "Part 1",
      "Part 2",
      "Part 3",
    ]);
  });

  it("leaves her own names blank for her to type", () => {
    expect(patternName("My own", 0, "January")).toBe("");
  });
});

describe("nextPartName", () => {
  it.each([
    ["Part 3", "Part 4"],
    ["Part 9", "Part 10"],
    ["Window 11", "Window 12"],
    ["March", "April"],
    ["December", "January"],
    ["Border", ""],
    ["2026", ""],
  ])("after %s comes '%s'", (last, next) => {
    expect(nextPartName(last)).toBe(next);
  });
});

describe("guessPartFiles", () => {
  const TWELVE = Array.from({ length: 12 }, (_, i) => `Part ${i + 1}`);

  /** What each part is guessed to have, leaving out the parts with no guess */
  const guessed = (partNames: string[], filenames: string[]) =>
    Object.fromEntries(
      guessPartFiles(partNames, filenames).flatMap((file, i) =>
        file === null ? [] : [[partNames[i], filenames[file]]],
      ),
    );

  it.each([
    ["february_FINAL.pdf", ["January", "February"], "February"],
    ["chart Part 1 v2.pdf", TWELVE, "Part 1"],
    ["QTLB-part-12.pdf", TWELVE, "Part 12"],
    // What a browser calls a second download
    ["Part 1 (2).pdf", TWELVE, "Part 1"],
    ["2026-12 part 3.pdf", TWELVE, "Part 3"],
    ["PART_07.saga", ["Part 07"], "Part 07"],
    ["flower-border.pdf", ["Flower", "Flower Border"], "Flower Border"],
    // A Mac spells an accent in a file's name as a letter and a separate mark
    ["fe\u0301vrier.pdf", ["F\u00e9vrier"], "F\u00e9vrier"],
  ])("reads %s as its part's", (filename, partNames, part) => {
    expect(guessed(partNames, [filename])).toEqual({ [part]: filename });
  });

  it.each([
    ["names no part", ["January", "Part 4"], "scan0043.pdf"],
    ["only has a number that ends in the part's", ["3"], "scan0043.pdf"],
    ["has two numbers that would make the part's if joined", ["Part 12"], "part 1-2.pdf"],
    ["names a part only in its file type", ["PDF"], "scan.pdf"],
    ["names two parts", ["January", "February"], "january-february.pdf"],
    ["names a part two parts share the name of", ["Border", "Border"], "border.pdf"],
    ["meets a part whose name has no letters or digits", ["★"], "scan.pdf"],
  ])("guesses nothing for a file that %s", (_, partNames, filename) => {
    expect(guessed(partNames, [filename])).toEqual({});
  });

  it("guesses neither of two files that name the same part, and still guesses the rest", () => {
    expect(
      guessed(["March", "April"], ["march.pdf", "March v2.pdf", "scan0043.pdf", "april.pdf"]),
    ).toEqual({ April: "april.pdf" });
  });
});
