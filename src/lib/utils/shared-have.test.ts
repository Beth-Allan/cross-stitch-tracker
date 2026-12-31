import { describe, expect, it } from "vitest";
import { mostToHave, shareOut, type LineWithHave } from "./shared-have";

const line = (id: string, data: Partial<LineWithHave> = {}): LineWithHave => ({
  id,
  ownNeed: 1,
  have: 0,
  notInUse: false,
  soFar: null,
  ...data,
});

/** What each line holds afterwards, in order. */
function after(lines: LineWithHave[], total: number) {
  const changed = shareOut(lines, total);
  return lines.map(({ id, have }) => changed.get(id) ?? have);
}

describe("shareOut", () => {
  it("fills each line to its own need, in order", () => {
    const three = [line("a"), line("b"), line("c")];
    expect(after(three, 3)).toEqual([1, 1, 1]);
    expect(after(three, 2)).toEqual([1, 1, 0]);
  });

  it("works back from the last line when some are taken away", () => {
    const full = [line("a", { have: 1 }), line("b", { have: 1 }), line("c", { have: 1 })];
    expect(after(full, 2)).toEqual([1, 1, 0]);
    expect(after(full, 0)).toEqual([0, 0, 0]);
  });

  it("gives what is left over to the line of unknown need, after every known one", () => {
    expect(after([line("a", { ownNeed: null }), line("b", { ownNeed: 2 })], 5)).toEqual([3, 2]);
  });

  it("gives what is left over to a line whose need may still grow", () => {
    expect(after([line("a"), line("b", { soFar: "1 of 3 parts counted" })], 4)).toEqual([1, 3]);
  });

  it("gives what is left over to the first line where every need is final", () => {
    expect(after([line("a"), line("b")], 5)).toEqual([4, 1]);
  });

  it("takes back what is past a need before what is within one", () => {
    expect(after([line("a", { have: 4 }), line("b", { have: 1 })], 3)).toEqual([2, 1]);
    expect(
      after([line("a", { ownNeed: null, have: 3 }), line("b", { ownNeed: 2, have: 2 })], 3),
    ).toEqual([1, 2]);
  });

  it("adds to ticked lines only, and takes from an unticked one last", () => {
    const lines = [line("a", { notInUse: true, have: 1 }), line("b"), line("c")];
    expect(after(lines, 3)).toEqual([1, 1, 1]);
    const short = [line("a", { notInUse: true }), line("b"), line("c")];
    expect(after(short, 2)).toEqual([0, 1, 1]);

    const full = [line("a", { have: 1 }), line("b", { notInUse: true, have: 2 })];
    expect(after(full, 2)).toEqual([0, 2]);
    expect(after(full, 1)).toEqual([0, 1]);
  });

  it("keeps a have whole where no line is ticked", () => {
    const unticked = [line("a", { notInUse: true }), line("b", { notInUse: true })];
    expect(after(unticked, 5).reduce((sum, have) => sum + have, 0)).toBe(5);
  });
});

describe("mostToHave", () => {
  const figures = { need: 3, have: 0, soFar: [] };

  it("is the shared need, and never less than what is already in hand", () => {
    expect(mostToHave([line("a")], figures)).toBe(3);
    expect(mostToHave([line("a")], { ...figures, have: 4 })).toBe(4);
  });

  it("has no limit while the need is unknown or so far, or no line is ticked", () => {
    expect(mostToHave([line("a")], { ...figures, need: null })).toBe(Infinity);
    const soFar = [{ projectId: "p", reason: "1 of 3 parts counted" }];
    expect(mostToHave([line("a")], { ...figures, soFar })).toBe(Infinity);
    expect(mostToHave([line("a", { notInUse: true })], { ...figures, need: 0 })).toBe(Infinity);
  });
});
