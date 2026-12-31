import { describe, expect, it } from "vitest";
import type { ProjectStatus } from "@/generated/prisma/client";
import { partsOut } from "./parts-out";
import { calculateSizeCategory, chartTotal } from "./size-category";

const FINISHED = new Date("2026-06-01T12:00:00Z");
const NO_SIZE = { stitchCount: null, stitchesWide: null, stitchesHigh: null };

const finished = { ...NO_SIZE, stitchCount: 1000, finishedAt: FINISHED };
const unfinished = { ...finished, finishedAt: null };
/** A SAL's frame, the size of the whole design (VOC-013). */
const frame = { ...NO_SIZE, stitchesWide: 120, stitchesHigh: 100 };

const chart = { stitchCount: 12000, stitchesWide: 120, stitchesHigh: 100 };

type Part = typeof finished | typeof unfinished | (typeof frame & { finishedAt: Date | null });

const sal = (parts: Part[], changes = {}) => ({
  status: "IN_PROGRESS" as ProjectStatus,
  stitchesCompleted: 3000,
  partsExpected: 12 as number | null,
  parts,
  ...changes,
});

describe("partsOut", () => {
  it("is caught up when every part that is out is finished and more are to come", () => {
    expect(partsOut(chart, sal([finished, finished, finished]))).toEqual({
      caughtUp: true,
      count: 3,
      percent: 100,
      wholePercent: 25,
    });
  });

  it("measures against the parts that are out once a new one arrives", () => {
    expect(partsOut(chart, sal([finished, finished, finished, unfinished]))).toEqual({
      caughtUp: false,
      count: 4,
      percent: 75,
      wholePercent: 25,
    });
  });

  it("counts stitches given to no part, and starting stitches", () => {
    const project = sal([finished, finished, finished, unfinished], { stitchesCompleted: 3500 });
    expect(partsOut(chart, project)).toMatchObject({ percent: 88, wholePercent: 29 });
  });

  it("is caught up with a finished part that has only a width × height", () => {
    const project = sal([{ ...frame, finishedAt: FINISHED }, finished, finished]);
    expect(partsOut(chart, project)).toMatchObject({ caughtUp: true, percent: 100 });
  });

  it("says nothing while an unfinished part is out and one has only a width × height", () => {
    expect(partsOut(chart, sal([{ ...frame, finishedAt: null }, finished, finished]))).toBeNull();
    expect(
      partsOut(chart, sal([{ ...frame, finishedAt: FINISHED }, finished, unfinished])),
    ).toBeNull();
  });

  it("stops at 99 while a part that is out is not finished, whatever was logged", () => {
    const project = sal([finished, finished, unfinished], { stitchesCompleted: 4000 });
    expect(partsOut(chart, project)).toMatchObject({ caughtUp: false, percent: 99 });
  });

  it.each([
    ["every expected part is in", sal(Array.from({ length: 12 }, () => finished))],
    ["more are in than she expected", sal([finished, finished], { partsExpected: 1 })],
    ["none is expected", sal([finished, finished], { partsExpected: null })],
    ["there are no parts", sal([])],
    ["there is no project", null],
  ])("says nothing when %s", (_case, project) => {
    expect(partsOut(chart, project)).toBeNull();
  });

  it("speaks for a project on hold", () => {
    expect(partsOut(chart, sal([finished], { status: "ON_HOLD" }))).toMatchObject({
      caughtUp: true,
    });
  });

  it.each<ProjectStatus>(["UNSTARTED", "KITTING", "KITTED", "FINISHED", "FFO"])(
    "says nothing for a project that is %s",
    (status) => {
      expect(partsOut(chart, sal([finished], { status }))).toBeNull();
    },
  );

  it("gives no share of the whole while the whole is not known", () => {
    const unsized = { ...NO_SIZE, stitchCount: 0 };
    expect(partsOut(unsized, sal([finished, finished, finished]))).toMatchObject({
      caughtUp: true,
      wholePercent: null,
    });
  });

  it.each([
    ["caught up", [finished, finished, finished]],
    ["behind", [finished, finished, finished, unfinished]],
  ])("leaves the project's own total and size alone when %s", (_case, parts) => {
    const total = chartTotal(chart, sal(parts));
    expect(total).toEqual({ count: 12000, approximate: false, soFar: false });
    expect(calculateSizeCategory(total.count)).toBe("Medium");
  });
});
