import { describe, expect, it } from "vitest";
import { partsTally } from "./parts-tally";

const parts = (entered: number, finished: number) =>
  Array.from({ length: entered }, (_, i) => ({
    finishedAt: i < finished ? new Date("2026-06-01T12:00:00Z") : null,
  }));

describe("partsTally", () => {
  it.each([
    ["every expected part in", 12, 2, 12, { finished: 2, all: 12, toGo: 10, toCome: 0 }],
    ["fewer in than expected", 3, 2, 12, { finished: 2, all: 12, toGo: 10, toCome: 9 }],
    ["none expected", 3, 0, null, { finished: 0, all: 3, toGo: 3, toCome: 0 }],
    ["more in than expected", 14, 2, 12, { finished: 2, all: 14, toGo: 12, toCome: 0 }],
    ["more finished than expected", 14, 14, 12, { finished: 14, all: 14, toGo: 0, toCome: 0 }],
  ])("with %s", (_case, entered, finished, expected, tally) => {
    expect(partsTally(parts(entered, finished), expected)).toEqual(tally);
  });
});
