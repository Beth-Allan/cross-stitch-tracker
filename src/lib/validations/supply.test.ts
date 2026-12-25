import { describe, expect, it } from "vitest";
import type { z } from "zod";
import {
  beadSchema,
  createAndAddBeadSchema,
  createAndAddSpecialtySchema,
  createAndAddThreadSchema,
  projectBeadSchema,
  projectSpecialtySchema,
  projectThreadSchema,
  specialtyItemSchema,
  supplyBrandSchema,
  threadSchema,
  updateQuantitySchema,
} from "./supply";

describe("supplyBrandSchema", () => {
  it("stores a blank website as absent rather than failing the URL rule", () => {
    expect(
      supplyBrandSchema.parse({ name: "DMC", website: "   ", supplyType: "THREAD" }).website,
    ).toBeNull();
  });

  it("still rejects a website that is not a link", () => {
    expect(() =>
      supplyBrandSchema.parse({ name: "DMC", website: "nope", supplyType: "THREAD" }),
    ).toThrow("Must be a valid URL");
  });
});

describe("specialtyItemSchema", () => {
  it("keeps an empty description as an empty string, because the column is not nullable", () => {
    const result = specialtyItemSchema.parse({
      brandId: "brand-1",
      productCode: "KR-001",
      colorName: "Gold braid",
      hexColor: "#D4AF37",
    });

    expect(result.description).toBe("");
  });

  it("trims the colour before checking it, the same rule the form applies", () => {
    const result = specialtyItemSchema.parse({
      brandId: "brand-1",
      productCode: "KR-001",
      colorName: "Gold braid",
      hexColor: " #D4AF37 ",
    });

    expect(result.hexColor).toBe("#D4AF37");
  });

  it("still requires a colour, because a specialty item always has one", () => {
    const result = specialtyItemSchema.safeParse({
      brandId: "brand-1",
      productCode: "KR-001",
      colorName: "Gold braid",
      hexColor: "",
    });

    expect(result.success).toBe(false);
  });
});

describe("wording a screen shows", () => {
  const thread = {
    brandId: "brand-1",
    colorCode: "310",
    colorName: "Black",
    hexColor: "#000000",
    colorFamily: "BLACK",
  };
  const bead = {
    brandId: "brand-1",
    productCode: "02010",
    colorName: "Ice",
    hexColor: "#FFFFFF",
    colorFamily: "WHITE",
  };
  const specialty = {
    brandId: "brand-1",
    productCode: "KR-001",
    colorName: "Gold braid",
    hexColor: "#D4AF37",
  };
  const quickThread = {
    projectId: "p1",
    name: "Soft Moss",
    brandId: "brand-1",
    colorFamily: "GREEN",
  };
  const quickBead = { projectId: "p1", name: "Seed Bead", brandId: "brand-1", colorFamily: "RED" };
  const quickSpecialty = { projectId: "p1", name: "Ribbon", brandId: "brand-1" };
  const tooLong = (box: string, max: number) =>
    `${box} is too long. It can be up to ${max} characters.`;
  const notWhole = (box: string) => `${box} must be a whole number.`;
  const tooBig = (box: string) =>
    `${box} is too big to save. The largest number it can hold is 2,147,483,647.`;

  it.each<[string, z.ZodType, unknown, string]>([
    [
      "a thread's color code",
      threadSchema,
      { ...thread, colorCode: "x".repeat(51) },
      tooLong("Color code", 50),
    ],
    [
      "a thread's color name",
      threadSchema,
      { ...thread, colorName: "x".repeat(201) },
      tooLong("Color name", 200),
    ],
    [
      "a bead's product code",
      beadSchema,
      { ...bead, productCode: "x".repeat(51) },
      tooLong("Product code", 50),
    ],
    [
      "a bead's color name",
      beadSchema,
      { ...bead, colorName: "x".repeat(201) },
      tooLong("Color name", 200),
    ],
    [
      "a specialty item's product code",
      specialtyItemSchema,
      { ...specialty, productCode: "x".repeat(51) },
      tooLong("Product code", 50),
    ],
    [
      "a specialty item's name",
      specialtyItemSchema,
      { ...specialty, colorName: "x".repeat(201) },
      tooLong("Color name", 200),
    ],
    [
      "a specialty item's description",
      specialtyItemSchema,
      { ...specialty, description: "x".repeat(2001) },
      tooLong("Description", 2000),
    ],
    [
      "a quick-add thread's name",
      createAndAddThreadSchema,
      { ...quickThread, name: "x".repeat(201) },
      tooLong("Color name", 200),
    ],
    [
      "a quick-add thread's code",
      createAndAddThreadSchema,
      { ...quickThread, colorCode: "x".repeat(21) },
      tooLong("Color code", 20),
    ],
    [
      "a quick-add bead's name",
      createAndAddBeadSchema,
      { ...quickBead, name: "x".repeat(201) },
      tooLong("Bead name", 200),
    ],
    [
      "a quick-add bead's code",
      createAndAddBeadSchema,
      { ...quickBead, code: "x".repeat(21) },
      tooLong("Product code", 20),
    ],
    [
      "a quick-add specialty item's name",
      createAndAddSpecialtySchema,
      { ...quickSpecialty, name: "x".repeat(201) },
      tooLong("Product name", 200),
    ],
    [
      "a quick-add specialty item's code",
      createAndAddSpecialtySchema,
      { ...quickSpecialty, code: "x".repeat(21) },
      tooLong("Product code", 20),
    ],
    [
      "a fractional stitch count on a project thread",
      projectThreadSchema,
      { projectId: "p1", threadId: "t1", stitchCount: 12.5 },
      notWhole("Stitch count"),
    ],
    [
      "a fractional need on a project thread",
      projectThreadSchema,
      { projectId: "p1", threadId: "t1", quantityRequired: 2.5 },
      notWhole("Need"),
    ],
    [
      "a fractional need on a project bead",
      projectBeadSchema,
      { projectId: "p1", beadId: "b1", quantityRequired: 2.5 },
      notWhole("Need"),
    ],
    [
      "a fractional need on a project specialty item",
      projectSpecialtySchema,
      { projectId: "p1", specialtyItemId: "s1", quantityRequired: 2.5 },
      notWhole("Need"),
    ],
    [
      "a project thread's stitch count past the limit",
      projectThreadSchema,
      { projectId: "p1", threadId: "t1", stitchCount: 2147483648 },
      tooBig("Stitch count"),
    ],
    [
      "a project thread's need past the limit",
      projectThreadSchema,
      { projectId: "p1", threadId: "t1", quantityRequired: 2147483648 },
      tooBig("Need"),
    ],
    [
      "a project bead's need past the limit",
      projectBeadSchema,
      { projectId: "p1", beadId: "b1", quantityRequired: 2147483648 },
      tooBig("Need"),
    ],
    [
      "a project specialty item's need past the limit",
      projectSpecialtySchema,
      { projectId: "p1", specialtyItemId: "s1", quantityRequired: 2147483648 },
      tooBig("Need"),
    ],
    [
      "an edited stitch count past the limit",
      updateQuantitySchema,
      { stitchCount: 2147483648 },
      tooBig("Stitch count"),
    ],
    [
      "an edited need past the limit",
      updateQuantitySchema,
      { quantityRequired: 2147483648 },
      tooBig("Need"),
    ],
    [
      "an edited have past the limit",
      updateQuantitySchema,
      { quantityAcquired: 2147483648 },
      tooBig("Have"),
    ],
  ])("%s", (_label, schema, payload, message) => {
    expect(schema.safeParse(payload).error?.issues[0].message).toBe(message);
  });
});

describe("a need typed into the add row", () => {
  it("keeps its mark on a project thread", () => {
    const parsed = projectThreadSchema.parse({
      projectId: "p1",
      threadId: "t1",
      isNeedOverridden: true,
    });
    expect(parsed.isNeedOverridden).toBe(true);
  });

  it("is not assumed: a project thread sent no mark is calculated", () => {
    expect(projectThreadSchema.parse({ projectId: "p1", threadId: "t1" }).isNeedOverridden).toBe(
      false,
    );
  });
});

describe("an unknown need", () => {
  it("is allowed on a project thread, as null", () => {
    const parsed = projectThreadSchema.parse({
      projectId: "p1",
      threadId: "t1",
      stitchCount: 5000,
      quantityRequired: null,
    });
    expect(parsed.quantityRequired).toBeNull();
  });

  it("is never what a project thread with no need sent gets: that still starts at 1", () => {
    expect(projectThreadSchema.parse({ projectId: "p1", threadId: "t1" }).quantityRequired).toBe(1);
  });

  it("is allowed in a quantity update, as null", () => {
    expect(updateQuantitySchema.parse({ quantityRequired: null }).quantityRequired).toBeNull();
  });

  it("is refused on a project bead or specialty item", () => {
    expect(
      projectBeadSchema.safeParse({ projectId: "p1", beadId: "b1", quantityRequired: null })
        .success,
    ).toBe(false);
    expect(
      projectSpecialtySchema.safeParse({
        projectId: "p1",
        specialtyItemId: "s1",
        quantityRequired: null,
      }).success,
    ).toBe(false);
  });
});

describe("createAndAddThreadSchema color family", () => {
  const payload = { projectId: "p1", name: "Christmas Red", brandId: "brand-1" };
  const messageFor = (colorFamily: unknown) =>
    createAndAddThreadSchema.safeParse({ ...payload, colorFamily }).error?.issues[0].message;

  it("says a missing color family is required", () => {
    expect(messageFor(undefined)).toBe("Color family is required");
    expect(messageFor(null)).toBe("Color family is required");
  });

  it("does not call a color family that was sent but is not on the list 'required'", () => {
    expect(messageFor("PURPLISH")).not.toBe("Color family is required");
  });
});

describe("a colour with no published value", () => {
  const thread = { brandId: "b1", colorCode: "002", colorName: "Gold" };
  const bead = { brandId: "b2", productCode: "00123", colorName: "Cream" };

  it("is a thread with a null colour and family", () => {
    const parsed = threadSchema.parse({ ...thread, hexColor: null, colorFamily: null });
    expect(parsed).toMatchObject({ hexColor: null, colorFamily: null });
  });

  it("is a bead with a null colour and family", () => {
    const parsed = beadSchema.parse({ ...bead, hexColor: null, colorFamily: null });
    expect(parsed).toMatchObject({ hexColor: null, colorFamily: null });
  });

  it("is what a blank colour box and a blank family choice save as", () => {
    const parsed = threadSchema.parse({ ...thread, hexColor: "  ", colorFamily: "" });
    expect(parsed).toMatchObject({ hexColor: null, colorFamily: null });
  });

  it("still refuses a malformed colour", () => {
    expect(threadSchema.safeParse({ ...thread, hexColor: "gold", colorFamily: null }).success).toBe(
      false,
    );
  });

  it("still requires the keys, so a caller cannot drop a colour by leaving it out", () => {
    const refusedFor = (result: { error?: { issues: { path: PropertyKey[] }[] } }) =>
      result.error?.issues.map((issue) => issue.path.join("."));

    // One key left out at a time: with both gone, either one's rule would hide the other's
    expect(refusedFor(threadSchema.safeParse({ ...thread, colorFamily: null }))).toEqual([
      "hexColor",
    ]);
    expect(refusedFor(threadSchema.safeParse({ ...thread, hexColor: null }))).toEqual([
      "colorFamily",
    ]);
    expect(refusedFor(beadSchema.safeParse({ ...bead, colorFamily: null }))).toEqual(["hexColor"]);
    expect(refusedFor(beadSchema.safeParse({ ...bead, hexColor: null }))).toEqual(["colorFamily"]);
  });
});

describe("threadSchema's discontinued mark", () => {
  const thread = {
    brandId: "b1",
    colorCode: "3887",
    colorName: "Very Dark Lavender",
    hexColor: null,
    colorFamily: null,
  };

  it("carries the mark and the substitute note, trimmed", () => {
    const parsed = threadSchema.parse({
      ...thread,
      discontinued: true,
      substituteNote: "  Usual swap: 3837 or 208  ",
    });
    expect(parsed).toMatchObject({ discontinued: true, substituteNote: "Usual swap: 3837 or 208" });
  });

  it("saves a blank note as no note", () => {
    expect(threadSchema.parse({ ...thread, substituteNote: "   " }).substituteNote).toBeNull();
  });

  it("leaves both out when a caller sends neither, so an update keeps what is saved", () => {
    const parsed = threadSchema.parse(thread);
    expect(parsed).not.toHaveProperty("discontinued");
    expect(parsed).not.toHaveProperty("substituteNote");
  });

  it("takes a 300-character note, which Kreinik's longest fits, and refuses a longer one", () => {
    expect(threadSchema.safeParse({ ...thread, substituteNote: "x".repeat(300) }).success).toBe(
      true,
    );
    const tooLong = threadSchema.safeParse({ ...thread, substituteNote: "x".repeat(301) });
    expect(tooLong.success).toBe(false);
    expect(tooLong.error?.issues[0].message).toBe(
      "Substitute note is too long. It can be up to 300 characters.",
    );
  });

  it("refuses a mark that is not true or false", () => {
    expect(threadSchema.safeParse({ ...thread, discontinued: "yes" }).success).toBe(false);
  });
});

describe("beadSchema's discontinued mark", () => {
  const bead = {
    brandId: "b1",
    productCode: "02044",
    colorName: "Allspice",
    hexColor: null,
    colorFamily: null,
  };

  it("carries the mark and the substitute note, trimmed", () => {
    const parsed = beadSchema.parse({
      ...bead,
      discontinued: true,
      substituteNote: "  Try 00330 Copper  ",
    });
    expect(parsed).toMatchObject({ discontinued: true, substituteNote: "Try 00330 Copper" });
  });

  it("saves a blank note as no note", () => {
    expect(beadSchema.parse({ ...bead, substituteNote: "   " }).substituteNote).toBeNull();
  });

  it("leaves both out when a caller sends neither, so an update keeps what is saved", () => {
    const parsed = beadSchema.parse(bead);
    expect(parsed).not.toHaveProperty("discontinued");
    expect(parsed).not.toHaveProperty("substituteNote");
  });

  it("takes a 300-character note, as a thread does, and refuses a longer one", () => {
    expect(beadSchema.safeParse({ ...bead, substituteNote: "x".repeat(300) }).success).toBe(true);
    const tooLong = beadSchema.safeParse({ ...bead, substituteNote: "x".repeat(301) });
    expect(tooLong.success).toBe(false);
    expect(tooLong.error?.issues[0].message).toBe(
      "Substitute note is too long. It can be up to 300 characters.",
    );
  });

  it("refuses a mark that is not true or false", () => {
    expect(beadSchema.safeParse({ ...bead, discontinued: "yes" }).success).toBe(false);
  });
});

describe("a brand's thread lines", () => {
  const line = (overrides: Record<string, unknown> = {}) => ({
    name: "Ribbon",
    skeinLength: "",
    skeinLengthUnit: "m",
    strandStructure: "",
    cutLengthInches: "",
    ...overrides,
  });
  const brand = (lines: unknown[], supplyType = "THREAD") => ({
    name: "Kreinik",
    supplyType,
    lines,
  });
  const firstMessage = (input: unknown) => {
    const result = supplyBrandSchema.safeParse(input);
    return result.success ? null : result.error.issues[0].message;
  };

  it("leaves a brand's lines alone when the form sends none", () => {
    expect(supplyBrandSchema.parse({ name: "DMC", supplyType: "THREAD" }).lines).toBeUndefined();
  });

  it("saves a line left wholly blank as unknown in every field", () => {
    expect(supplyBrandSchema.parse(brand([line()])).lines).toEqual([
      { name: "Ribbon", skeinLengthMm: null, strandStructure: null, cutLengthInches: null },
    ]);
  });

  it("turns a length in metres into whole millimetres", () => {
    const [saved] = supplyBrandSchema.parse(
      brand([line({ skeinLength: "11", strandStructure: "USED_WHOLE", cutLengthInches: "15" })]),
    ).lines!;
    expect(saved).toEqual({
      name: "Ribbon",
      skeinLengthMm: 11000,
      strandStructure: "USED_WHOLE",
      cutLengthInches: 15,
    });
  });

  it("turns a length in yards into whole millimetres", () => {
    const [saved] = supplyBrandSchema.parse(
      brand([line({ skeinLength: " 5 ", skeinLengthUnit: "yd", strandStructure: "SIX_STRAND" })]),
    ).lines!;
    expect(saved.skeinLengthMm).toBe(4572);
    expect(saved.strandStructure).toBe("SIX_STRAND");
  });

  it("keeps a saved line's id so the action edits that line", () => {
    const [saved] = supplyBrandSchema.parse(brand([line({ id: "line-1" })])).lines!;
    expect(saved.id).toBe("line-1");
  });

  it("trims a line's name, and a blank name stays blank", () => {
    const lines = supplyBrandSchema.parse(
      brand([line({ name: "  " }), line({ name: " Ribbon " })]),
    ).lines!;
    expect(lines.map((l) => l.name)).toEqual(["", "Ribbon"]);
  });

  it("refuses a length that is not a number above zero", () => {
    expect(firstMessage(brand([line({ skeinLength: "ten" })]))).toBe(
      "Enter the length as a number above zero, or leave it blank.",
    );
    expect(firstMessage(brand([line({ skeinLength: "0" })]))).toBe(
      "Enter the length as a number above zero, or leave it blank.",
    );
  });

  it("refuses a cut that is not a whole number of inches", () => {
    expect(firstMessage(brand([line({ cutLengthInches: "15.5" })]))).toBe(
      "Enter the cut in whole inches, or leave it blank.",
    );
    expect(firstMessage(brand([line({ cutLengthInches: "-2" })]))).toBe(
      "Enter the cut in whole inches, or leave it blank.",
    );
  });

  it("refuses a cut so short that nothing is left once the ends are lost", () => {
    // THR-016: about 3 inches of every cut is lost
    expect(firstMessage(brand([line({ cutLengthInches: "3" })]))).toBe(
      "A cut that short leaves nothing to stitch with once the ends are lost.",
    );
    expect(firstMessage(brand([line({ cutLengthInches: "4" })]))).toBeNull();
  });

  it("refuses a cut too long to save as too long, not as too short", () => {
    expect(firstMessage(brand([line({ cutLengthInches: "3000000000" })]))).toBe(
      "That cut is too long to save.",
    );
  });

  it("refuses a length too long to save as too long, not as below zero", () => {
    expect(firstMessage(brand([line({ skeinLength: "3000000" })]))).toBe(
      "That length is too long to save.",
    );
  });

  it("refuses a length shorter than one of the line's own cuts", () => {
    // 24 in = 609.6 mm, so 0.6 m gives no whole 24-inch cut, and 0.61 m gives one
    expect(firstMessage(brand([line({ skeinLength: "0.6", cutLengthInches: "24" })]))).toBe(
      "That length is shorter than one cut, so it would give no skeins. Check the length and the cut.",
    );
    expect(firstMessage(brand([line({ skeinLength: "0.61", cutLengthInches: "24" })]))).toBeNull();
    // with no cut recorded there is nothing to measure the length against
    expect(firstMessage(brand([line({ skeinLength: "0.1" })]))).toBeNull();
  });

  it("refuses two lines with the same name, case aside", () => {
    expect(firstMessage(brand([line({ name: "Ribbon" }), line({ name: "ribbon " })]))).toBe(
      'Two lines can\'t both be called "ribbon".',
    );
  });

  it("refuses two lines left without a name", () => {
    expect(firstMessage(brand([line({ name: "" }), line({ name: " " })]))).toBe(
      "Only one line can be left without a name.",
    );
  });

  it("refuses lines on a bead or specialty brand", () => {
    expect(firstMessage(brand([line()], "BEAD"))).toBe("Only a thread brand has lines.");
    expect(firstMessage(brand([line()], "SPECIALTY"))).toBe("Only a thread brand has lines.");
  });

  it("refuses a strand structure off the list", () => {
    expect(firstMessage(brand([line({ strandStructure: "FOUR_STRAND" })]))).not.toBeNull();
  });
});
