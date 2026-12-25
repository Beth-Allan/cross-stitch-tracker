import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  optionalDateString,
  optionalChoice,
  optionalText,
  optionalUrl,
  tooBigToSave,
  tooLong,
  wholeNumber,
} from "./fields";

describe("optionalText", () => {
  const schema = z.object({ notes: optionalText(20, "Notes too long") });

  it("trims surrounding whitespace", () => {
    expect(schema.parse({ notes: "  hello  " }).notes).toBe("hello");
  });

  it("turns a whitespace-only value into null", () => {
    expect(schema.parse({ notes: "   " }).notes).toBeNull();
  });

  it("turns an empty string into null", () => {
    expect(schema.parse({ notes: "" }).notes).toBeNull();
  });

  it("keeps an explicit null", () => {
    expect(schema.parse({ notes: null }).notes).toBeNull();
  });

  it("defaults to null when the field is absent", () => {
    expect(schema.parse({}).notes).toBeNull();
  });

  it("measures the length limit against the trimmed value", () => {
    expect(schema.parse({ notes: `${"a".repeat(20)}     ` }).notes).toBe("a".repeat(20));
    expect(() => schema.parse({ notes: "a".repeat(21) })).toThrow("Notes too long");
  });
});

describe("optionalUrl", () => {
  const schema = z.object({ website: optionalUrl() });

  it("trims surrounding whitespace", () => {
    expect(schema.parse({ website: "  https://example.com  " }).website).toBe(
      "https://example.com",
    );
  });

  it("turns a whitespace-only value into null instead of failing the URL rule", () => {
    expect(schema.parse({ website: "   " }).website).toBeNull();
  });

  it("defaults to null when the field is absent", () => {
    expect(schema.parse({}).website).toBeNull();
  });

  it("still rejects a value that is not a URL", () => {
    expect(() => schema.parse({ website: "not a url" })).toThrow("Must be a valid URL");
  });

  it.each(["javascript:alert(1)", "JavaScript:alert(1)", "data:text/html,hi", "ftp://example.com"])(
    "refuses %s, which is not a web address",
    (website) => {
      expect(() => schema.parse({ website })).toThrow("Must be a valid URL");
    },
  );

  it("accepts an http address as well as an https one", () => {
    expect(schema.parse({ website: "http://example.com" }).website).toBe("http://example.com");
  });

  it("uses a caller-supplied message", () => {
    const custom = z.object({ website: optionalUrl("Website must be a link") });
    expect(() => custom.parse({ website: "nope" })).toThrow("Website must be a link");
  });
});

describe("optionalChoice", () => {
  const schema = z.object({ designerId: optionalChoice() });

  it("turns an empty selection into null rather than an empty id", () => {
    expect(schema.parse({ designerId: "" }).designerId).toBeNull();
    expect(schema.parse({ designerId: "   " }).designerId).toBeNull();
  });

  it("trims a real id", () => {
    expect(schema.parse({ designerId: " abc123 " }).designerId).toBe("abc123");
  });

  it("defaults to null when the field is absent", () => {
    expect(schema.parse({}).designerId).toBeNull();
  });
});

describe("optionalDateString", () => {
  const schema = z.object({ startDate: optionalDateString() });

  it("accepts a calendar date string", () => {
    expect(schema.parse({ startDate: "2026-08-19" }).startDate).toBe("2026-08-19");
  });

  it("accepts null and defaults to null", () => {
    expect(schema.parse({ startDate: null }).startDate).toBeNull();
    expect(schema.parse({}).startDate).toBeNull();
  });

  it("rejects an unparseable date", () => {
    expect(() => schema.parse({ startDate: "not-a-date" })).toThrow("Invalid date");
  });

  it.each(["2026-08-19T23:30:00-06:00", "2026-08-19T00:00:00.000Z", "8/19/2026", "2026-02-31"])(
    "rejects %s, which is not a calendar date",
    (value) => {
      expect(() => schema.parse({ startDate: value })).toThrow("Invalid date");
    },
  );
});

describe("wholeNumber", () => {
  const schema = wholeNumber("Need");

  it("accepts a whole number", () => {
    expect(schema.parse(12)).toBe(12);
  });

  it("names the box when it refuses a fraction", () => {
    expect(schema.safeParse(2.5).error?.issues[0].message).toBe("Need must be a whole number.");
  });

  it("accepts the largest number the database can hold", () => {
    expect(schema.parse(2147483647)).toBe(2147483647);
  });

  it("names the box and the limit one past the largest number", () => {
    expect(schema.safeParse(2147483648).error?.issues[0].message).toBe(
      "Need is too big to save. The largest number it can hold is 2,147,483,647.",
    );
  });

  it("refuses a number too large to hold exactly without calling it a fraction", () => {
    const result = schema.safeParse(1e20);

    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe(
      "Need is too big to save. The largest number it can hold is 2,147,483,647.",
    );
  });
});

describe("wholeNumber far below zero", () => {
  it("is not called too big", () => {
    expect(wholeNumber("Need").safeParse(-1e20).error?.issues[0].message).not.toContain("too big");
  });
});

describe("tooBigToSave", () => {
  it("answers in the schema's words only past the largest number", () => {
    expect(tooBigToSave("Stitch count", 2147483647)).toBeNull();
    expect(tooBigToSave("Stitch count", 2147483648)).toBe(
      "Stitch count is too big to save. The largest number it can hold is 2,147,483,647.",
    );
  });
});

describe("tooLong", () => {
  it("names the box and how much it can hold", () => {
    expect(tooLong("Color code", 50)).toBe(
      "Color code is too long. It can be up to 50 characters.",
    );
  });
});
