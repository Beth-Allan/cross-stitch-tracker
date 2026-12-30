import { describe, expect, it } from "vitest";
import type { ProjectStatus } from "@/generated/prisma/client";
import { partsFinishedLine, partsInLine, partsTally } from "./parts-tally";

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

const project = (
  entered: number,
  finished: number,
  partsExpected: number | null,
  status: ProjectStatus = "IN_PROGRESS",
) => ({
  status,
  partsExpected,
  parts: Array.from({ length: entered }, () => ({})),
  _count: { parts: finished },
});

describe("partsFinishedLine", () => {
  it.each([
    ["every expected part in", project(12, 2, 12), "2 of 12 parts finished"],
    ["fewer in than expected", project(3, 2, 12), "2 of 12 parts finished"],
    ["none expected", project(3, 0, null), "0 of 3 parts finished"],
    ["more in than expected", project(14, 2, 12), "2 of 14 parts finished"],
    ["a single part", project(1, 0, null), "0 of 1 part finished"],
  ])("with %s", (_case, stitching, line) => {
    expect(partsFinishedLine(stitching)).toBe(line);
  });

  it("says nothing for a project without parts, even one that expects some", () => {
    expect(partsFinishedLine(project(0, 0, null))).toBeNull();
    expect(partsFinishedLine(project(0, 0, 12))).toBeNull();
  });

  it("says the same for a project on hold", () => {
    expect(partsFinishedLine(project(12, 2, 12, "ON_HOLD"))).toBe("2 of 12 parts finished");
  });

  it.each<ProjectStatus>(["UNSTARTED", "KITTING", "KITTED", "FINISHED", "FFO"])(
    "says nothing for a project that is %s",
    (status) => {
      expect(partsFinishedLine(project(12, 2, 12, status))).toBeNull();
    },
  );
});

describe("partsInLine", () => {
  it.each([
    ["every expected part in", project(12, 0, 12), "12 parts"],
    ["fewer in than expected", project(3, 0, 12), "3 of 12 parts in"],
    ["none expected", project(3, 0, null), "3 parts"],
    ["more in than expected", project(14, 0, 12), "14 parts"],
    ["a single part", project(1, 0, null), "1 part"],
    ["no parts", project(0, 0, null), null],
    ["none in yet of those expected", project(0, 0, 12), null],
  ])("with %s", (_case, waiting, line) => {
    expect(partsInLine(waiting)).toBe(line);
  });
});
