import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_CALC_PARAMS } from "./types";

describe("DEFAULT_CALC_PARAMS", () => {
  it("assumes 14 count, 2 strands, over one (THR-018), with 20% waste", () => {
    expect(DEFAULT_CALC_PARAMS).toEqual({
      fabricCount: 14,
      strandCount: 2,
      overCount: 1,
      wastePercent: 20,
    });
  });

  it.each(["strandCount", "overCount", "wastePercent"] as const)(
    "matches the %s the database gives a project saved without one",
    (setting) => {
      const schema = readFileSync(resolve(process.cwd(), "prisma/schema.prisma"), "utf8");
      const project = schema.match(/^model Project \{$([\s\S]*?)^\}$/m)?.[1];
      const saved = project?.match(
        new RegExp(`^\\s*${setting}\\s+Int\\s+@default\\((\\d+)\\)`, "m"),
      );

      expect(Number(saved?.[1])).toBe(DEFAULT_CALC_PARAMS[setting]);
    },
  );
});
