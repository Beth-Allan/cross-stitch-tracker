import { describe, expect, it } from "vitest";
import { sessionFormSchema } from "./session";

describe("sessionFormSchema", () => {
  const validInput = {
    projectId: "proj-1",
    date: "2026-04-10",
    stitchCount: 100,
    timeSpentMinutes: 60,
    photoKey: "sessions/proj-1/abc123.jpg",
  };

  it("parses valid session with all fields", () => {
    const result = sessionFormSchema.parse(validInput);
    expect(result).toEqual(validInput);
  });

  it("parses valid session with optional fields null", () => {
    const result = sessionFormSchema.parse({
      projectId: "proj-1",
      date: "2026-04-10",
      stitchCount: 100,
      timeSpentMinutes: null,
      photoKey: null,
    });
    expect(result.timeSpentMinutes).toBeNull();
    expect(result.photoKey).toBeNull();
  });

  it("rejects empty projectId", () => {
    expect(() => sessionFormSchema.parse({ ...validInput, projectId: "" })).toThrow(
      "Project is required",
    );
  });

  it("rejects stitchCount of 0", () => {
    expect(() => sessionFormSchema.parse({ ...validInput, stitchCount: 0 })).toThrow(
      "Stitch count must be at least 1",
    );
  });

  it("rejects negative stitchCount", () => {
    expect(() => sessionFormSchema.parse({ ...validInput, stitchCount: -5 })).toThrow(
      "Stitch count must be at least 1",
    );
  });

  it("rejects non-integer stitchCount", () => {
    expect(() => sessionFormSchema.parse({ ...validInput, stitchCount: 1.5 })).toThrow(
      "Stitch count must be a whole number",
    );
  });

  it("rejects invalid date string", () => {
    expect(() => sessionFormSchema.parse({ ...validInput, date: "not-a-date" })).toThrow(
      "Invalid date",
    );
  });

  it("rejects a date carrying a time component", () => {
    expect(() => sessionFormSchema.parse({ ...validInput, date: "2026-04-10T12:00:00Z" })).toThrow(
      "Invalid date",
    );
  });

  it("rejects a well-shaped but impossible date", () => {
    expect(() => sessionFormSchema.parse({ ...validInput, date: "2026-02-31" })).toThrow(
      "Invalid date",
    );
  });

  it("rejects negative timeSpentMinutes", () => {
    expect(() => sessionFormSchema.parse({ ...validInput, timeSpentMinutes: -1 })).toThrow(
      "Time cannot be negative",
    );
  });

  it("defaults timeSpentMinutes to null when omitted", () => {
    const { timeSpentMinutes: _, ...withoutTime } = validInput;
    const result = sessionFormSchema.parse(withoutTime);
    expect(result.timeSpentMinutes).toBeNull();
  });

  it("defaults photoKey to null when omitted", () => {
    const { photoKey: _, ...withoutPhoto } = validInput;
    const result = sessionFormSchema.parse(withoutPhoto);
    expect(result.photoKey).toBeNull();
  });

  it("rejects whitespace-only projectId after trim", () => {
    expect(() => sessionFormSchema.parse({ ...validInput, projectId: "   " })).toThrow(
      "Project is required",
    );
  });

  it("trims leading and trailing whitespace from projectId", () => {
    const result = sessionFormSchema.parse({ ...validInput, projectId: " proj-1 " });
    expect(result.projectId).toBe("proj-1");
  });
});

describe("sessionFormSchema past what the database can hold", () => {
  const session = { projectId: "proj-1", date: "2026-04-10", stitchCount: 100 };

  it.each([
    ["stitchCount", "Stitch count"],
    ["timeSpentMinutes", "Time spent"],
  ])("refuses %s, naming its box", (field, box) => {
    const result = sessionFormSchema.safeParse({ ...session, [field]: 2147483648 });

    expect(result.error?.issues[0].message).toBe(
      `${box} is too big to save. The largest number it can hold is 2,147,483,647.`,
    );
  });
});

describe("sessionFormSchema — the parts a session is shared between", () => {
  const session = { projectId: "proj-1", date: "2026-04-10", stitchCount: 230 };
  const march = { partId: "part-3", stitches: 150 };
  const april = { partId: "part-4", stitches: 80 };

  function refusal(parts: unknown) {
    return sessionFormSchema.safeParse({ ...session, parts }).error?.issues[0].message;
  }

  it("keeps a list left out apart from an empty one", () => {
    expect(sessionFormSchema.parse(session).parts).toBeUndefined();
    expect(sessionFormSchema.parse({ ...session, parts: [] }).parts).toEqual([]);
  });

  it("accepts parts that come to the total, or to less", () => {
    expect(refusal([march, april])).toBeUndefined();
    expect(refusal([march])).toBeUndefined();
  });

  it("refuses parts that come to more than the total", () => {
    expect(refusal([march, { ...april, stitches: 81 }])).toBe(
      "The parts add up to more than this session's total",
    );
  });

  it("refuses one part named twice", () => {
    expect(refusal([march, { ...march, stitches: 10 }])).toBe("A part is listed twice");
  });

  it("refuses a part given nothing, or a fraction of a stitch", () => {
    expect(refusal([{ ...march, stitches: 0 }])).toBe("Stitch count must be at least 1");
    expect(refusal([{ ...march, stitches: 1.5 }])).toBe("Stitch count must be a whole number.");
  });
});
