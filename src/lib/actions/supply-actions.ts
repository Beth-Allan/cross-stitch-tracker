"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { DEFAULT_SUPPLY_HEX } from "@/lib/constants";
import { findOwnedProject } from "@/lib/queries/project-owner";
import { naturalSortByCode } from "@/lib/utils/natural-sort";
import {
  threadSchema,
  beadSchema,
  specialtyItemSchema,
  supplyBrandSchema,
  projectThreadSchema,
  projectBeadSchema,
  projectSpecialtySchema,
  updateQuantitySchema,
  createAndAddThreadSchema,
  createAndAddBeadSchema,
  createAndAddSpecialtySchema,
  duplicateLineNameMessage,
} from "@/lib/validations/supply";
import type {
  BeadInput,
  CreateAndAddBeadInput,
  CreateAndAddSpecialtyInput,
  CreateAndAddThreadInput,
  ProjectBeadInput,
  ProjectSpecialtyInput,
  ProjectThreadInput,
  SpecialtyItemInput,
  SupplyBrandInput,
  ThreadInput,
  ThreadLineValidated,
  UpdateQuantityInput,
} from "@/lib/validations/supply";
import {
  CATALOGUE_CODE_LOCKED,
  CATALOGUE_LINE_LOCKED,
  brandStillHoldsSupplies,
  firstValidationMessage,
  isDuplicateKeyError,
} from "@/lib/utils/action-errors";
import type { SkeinLine } from "@/types/supply";
import { holdProject } from "./project-progress";
import { removeFromOne } from "./shared-project-members";
import { saveLineHave } from "./shared-supplies";
import { HAS_STITCHES, reworkLineNeeds, reworkNeedFromParts } from "./thread-need-rework";
import { customBrandName } from "@/lib/utils/supply-label";

/**
 * Resolve a brandId for inline supply creation. When the client sends
 * "default" (no brand chosen in quick-add), upsert a "Custom" brand
 * of the appropriate supply type so there is always a valid FK target.
 */
async function resolveDefaultBrandId(
  brandId: string,
  supplyType: "THREAD" | "BEAD" | "SPECIALTY",
  db: Prisma.TransactionClient = prisma,
): Promise<string> {
  if (brandId !== "default") return brandId;

  // Use distinct brand names per supply type so each type gets its own
  // "Custom" brand record with the correct supplyType field.
  const brandName = customBrandName(supplyType);
  const brand = await db.supplyBrand.upsert({
    where: { name: brandName },
    create: { name: brandName, supplyType },
    update: {},
  });
  return brand.id;
}

const THREAD_LINE_FIELDS = {
  id: true,
  name: true,
  skeinLengthMm: true,
  strandStructure: true,
  cutLengthInches: true,
} as const;

type ResolvedThreadLine =
  | { line: Prisma.ThreadLineGetPayload<{ select: typeof THREAD_LINE_FIELDS }> }
  | { refusal: string };

/**
 * The line a new, re-branded or re-lined thread is filed on. The brand must be a thread brand, and
 * a line chosen one of its own. With none chosen, a brand's only line is the answer, and a brand
 * with none gets its one blank line, length, strand structure and cut unknown. A brand with several
 * (Kreinik, DMC) is refused, never guessed: which line a thread belongs to changes its skein count.
 */
async function resolveThreadLine(
  tx: Prisma.TransactionClient,
  brandId: string,
  chosenLineId: string | null | undefined,
): Promise<ResolvedThreadLine> {
  const otherTypeBrand = await tx.supplyBrand.findFirst({
    where: { id: brandId, supplyType: { not: "THREAD" } },
    select: { name: true },
  });
  if (otherTypeBrand) {
    return { refusal: `${otherTypeBrand.name} isn't a thread brand. Choose a thread brand.` };
  }
  if (chosenLineId) {
    const line = await tx.threadLine.findFirst({
      where: { id: chosenLineId, brandId },
      select: THREAD_LINE_FIELDS,
    });
    return line
      ? { line }
      : { refusal: "The line chosen isn't one of this brand's lines. Choose one of its own." };
  }
  const lines = await tx.threadLine.findMany({
    where: { brandId },
    select: { ...THREAD_LINE_FIELDS, brand: { select: { name: true } } },
    take: 2,
  });
  if (lines.length > 1) {
    return {
      refusal: `${lines[0].brand.name} has several thread lines. Choose the line this thread belongs to.`,
    };
  }
  if (lines.length === 1) {
    const { brand: _brand, ...line } = lines[0];
    return { line };
  }
  // An upsert on the blank-name key, so two threads filed at once on a brand with no line meet
  // on one line instead of the second failing on the unique index.
  const line = await tx.threadLine.upsert({
    where: { brandId_name: { brandId, name: "" } },
    create: {
      brandId,
      name: "",
      skeinLengthMm: null,
      strandStructure: null,
      cutLengthInches: null,
    },
    update: {},
    select: THREAD_LINE_FIELDS,
  });
  return { line };
}

type SupplyKind = "thread" | "bead" | "specialty item";

/** How a code left blank is stored, on every create path, so one brand holds one code-less colour. */
const NO_CODE = "CUSTOM";

/**
 * Why a create hit the brand's unique code. A blank code is stored as `"CUSTOM"`, so a second
 * code-less colour in one brand collides with the first: Beth ruled it refused with a way forward,
 * never a second meaning for `"CUSTOM"`. A typed code keeps the catalogue forms' wording.
 */
async function duplicateCodeRefusal(
  kind: SupplyKind,
  code: string,
  brandId: string,
): Promise<string> {
  if (code && code !== NO_CODE) return `A ${kind} with that code already exists for this brand`;
  // A failed lookup still refuses: the brand's name is a courtesy, the refusal is the answer
  const brand = await prisma.supplyBrand
    .findUnique({ where: { id: brandId }, select: { name: true } })
    .catch((error: unknown) => {
      console.error("duplicateCodeRefusal brand lookup error:", error);
      return null;
    });
  return `${brand?.name ?? "This brand"} already has a colour with no code. Give this one a code (any short label) so the two can be told apart.`;
}

type DiscontinuedMarkFields = { discontinued: boolean; substituteNote: string | null };

/**
 * Whether an edit changes a saved thread's or bead's mark or note. A field left out keeps what is
 * saved, so it changes nothing. The mark shows on project pages and the shopping list, which a
 * tick does not otherwise refresh.
 */
function markChanged(
  saved: DiscontinuedMarkFields | null,
  sent: { discontinued?: boolean; substituteNote?: string | null },
) {
  return (
    saved != null &&
    ((sent.discontinued !== undefined && sent.discontinued !== saved.discontinued) ||
      (sent.substituteNote !== undefined && sent.substituteNote !== saved.substituteNote))
  );
}

/**
 * Whether a line has all three figures the calculator reads. It does not repeat the calculator's
 * other check, a length shorter than one cut, because the brand form refuses such a line.
 */
const isKnownSkeinLine = (line: SkeinLine) =>
  line.skeinLengthMm !== null && line.strandStructure !== null && line.cutLengthInches !== null;

const sameSkeinLine = (a: SkeinLine, b: SkeinLine) =>
  a.skeinLengthMm === b.skeinLengthMm &&
  a.strandStructure === b.strandStructure &&
  a.cutLengthInches === b.cutLengthInches;

export async function createThread(formData: ThreadInput) {
  await requireAuth();
  let colorCode = "";
  let brandId = "";

  try {
    const { lineId: chosenLineId, ...validated } = threadSchema.parse(formData);
    colorCode = validated.colorCode;
    brandId = validated.brandId;
    const created = await prisma.$transaction(async (tx) => {
      brandId = await resolveDefaultBrandId(validated.brandId, "THREAD", tx);
      const resolved = await resolveThreadLine(tx, brandId, chosenLineId);
      if ("refusal" in resolved) return resolved;
      const thread = await tx.thread.create({
        data: { ...validated, brandId, lineId: resolved.line.id },
      });
      return { thread: { ...thread, line: resolved.line } };
    });
    if ("refusal" in created) return { success: false as const, error: created.refusal };
    revalidatePath("/supplies");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const, thread: created.thread };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    if (isDuplicateKeyError(error)) {
      return {
        success: false as const,
        error: await duplicateCodeRefusal("thread", colorCode, brandId),
      };
    }
    console.error("createThread error:", error);
    return { success: false as const, error: "Failed to create thread" };
  }
}

export async function updateThread(id: string, formData: ThreadInput) {
  await requireAuth();

  try {
    const { lineId: chosenLineId, ...validated } = threadSchema.parse(formData);
    const updated = await prisma.$transaction(async (tx) => {
      const current = await tx.thread.findUnique({
        where: { id },
        select: {
          brandId: true,
          colorCode: true,
          fromCatalogue: true,
          line: { select: THREAD_LINE_FIELDS },
          discontinued: true,
          substituteNote: true,
        },
      });
      // The list owns a marked colour's code and brand: an edit here would leave the next
      // deploy re-adding the original beside it. Compared with what is saved, so a form that
      // resends them unchanged still saves
      if (
        current?.fromCatalogue &&
        (current.colorCode !== validated.colorCode || current.brandId !== validated.brandId)
      ) {
        return { refusal: CATALOGUE_CODE_LOCKED };
      }
      const brandChanged = current != null && current.brandId !== validated.brandId;
      // A line sent is a move only when it is not the thread's own; left out, the line is kept
      const lineChosen = current != null && !!chosenLineId && chosenLineId !== current.line.id;
      // The list files a marked colour on its own line, as it does its code and brand
      if (current?.fromCatalogue && lineChosen) {
        return { refusal: CATALOGUE_LINE_LOCKED };
      }
      const projectMarkChanged = markChanged(current, validated);
      // A line belongs to one brand, so a thread changing brand must change line with it
      if (current && (brandChanged || lineChosen)) {
        const resolved = await resolveThreadLine(tx, validated.brandId, chosenLineId);
        if ("refusal" in resolved) return resolved;
        const thread = await tx.thread.update({
          where: { id },
          data: { ...validated, lineId: resolved.line.id },
        });
        // A calculated need was worked out from the old line's length, structure and cut, so on a line
        // that differs the calculator can no longer stand behind it: it becomes unknown, and
        // re-entering the stitch count works it out from the new line. A need typed by hand, or
        // one with no stitch count behind it, was never the calculator's and stays.
        if (!sameSkeinLine(current.line, resolved.line)) {
          await tx.projectThread.updateMany({
            where: { threadId: id, isNeedOverridden: false, ...HAS_STITCHES },
            data: { quantityRequired: null },
          });
          return { thread, projectPagesChanged: true };
        }
        // Project pages name a thread's line, so a move within its brand shows there even when
        // every need stands
        return { thread, projectPagesChanged: projectMarkChanged || lineChosen };
      }
      const thread = await tx.thread.update({ where: { id }, data: validated });
      return { thread, projectPagesChanged: projectMarkChanged };
    });
    if ("refusal" in updated) return { success: false as const, error: updated.refusal };
    revalidatePath("/supplies");
    if (updated.projectPagesChanged) {
      // Needs that just became unknown, or a changed mark, show on project pages and the shopping list
      revalidatePath("/charts");
      revalidatePath("/shopping");
    }
    revalidateTag("stats", { expire: 0 });
    return { success: true as const, thread: updated.thread };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    if (isDuplicateKeyError(error)) {
      return {
        success: false as const,
        error: "A thread with that code already exists for this brand",
      };
    }
    console.error("updateThread error:", error);
    return { success: false as const, error: "Failed to update thread" };
  }
}

export async function deleteThread(id: string) {
  await requireAuth();

  try {
    await prisma.thread.delete({ where: { id } });
    revalidatePath("/supplies");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const };
  } catch (error) {
    console.error("deleteThread error:", error);
    return { success: false as const, error: "Failed to delete thread" };
  }
}

export async function getThreads(brandId?: string, colorFamily?: string) {
  await requireAuth();

  const where: Record<string, unknown> = {};
  if (brandId) where.brandId = brandId;
  if (colorFamily) where.colorFamily = colorFamily;

  const threads = await prisma.thread.findMany({
    where,
    include: { brand: true, line: true },
  });
  // One Kreinik code sits in up to three lines; without a tie-break the database's order shows,
  // and it can change from one load to the next.
  return threads.sort(
    (a, b) =>
      naturalSortByCode(a.colorCode, b.colorCode) ||
      naturalSortByCode(a.brand.name, b.brand.name) ||
      naturalSortByCode(a.line.name, b.line.name) ||
      (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
}

export async function createBead(formData: BeadInput) {
  await requireAuth();
  let productCode = "";
  let resolvedBrandId = "";

  try {
    const validated = beadSchema.parse(formData);
    productCode = validated.productCode;
    resolvedBrandId = await resolveDefaultBrandId(validated.brandId, "BEAD");
    const bead = await prisma.bead.create({
      data: { ...validated, brandId: resolvedBrandId },
    });
    revalidatePath("/supplies");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const, bead };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    if (isDuplicateKeyError(error)) {
      return {
        success: false as const,
        error: await duplicateCodeRefusal("bead", productCode, resolvedBrandId),
      };
    }
    console.error("createBead error:", error);
    return { success: false as const, error: "Failed to create bead" };
  }
}

export async function updateBead(id: string, formData: BeadInput) {
  await requireAuth();

  try {
    const validated = beadSchema.parse(formData);
    const updated = await prisma.$transaction(async (tx) => {
      const current = await tx.bead.findUnique({
        where: { id },
        select: {
          brandId: true,
          productCode: true,
          fromCatalogue: true,
          discontinued: true,
          substituteNote: true,
        },
      });
      // As on a thread, the list owns a marked bead's code and brand
      if (
        current?.fromCatalogue &&
        (current.productCode !== validated.productCode || current.brandId !== validated.brandId)
      ) {
        return { refusal: CATALOGUE_CODE_LOCKED };
      }
      const bead = await tx.bead.update({ where: { id }, data: validated });
      return { bead, projectPagesChanged: markChanged(current, validated) };
    });
    if ("refusal" in updated) return { success: false as const, error: updated.refusal };
    const { bead } = updated;
    revalidatePath("/supplies");
    if (updated.projectPagesChanged) {
      // Refreshed as a thread's are, so the bead mark is current wherever those pages show it
      revalidatePath("/charts");
      revalidatePath("/shopping");
    }
    revalidateTag("stats", { expire: 0 });
    return { success: true as const, bead };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    if (isDuplicateKeyError(error)) {
      return {
        success: false as const,
        error: "A bead with that code already exists for this brand",
      };
    }
    console.error("updateBead error:", error);
    return { success: false as const, error: "Failed to update bead" };
  }
}

export async function deleteBead(id: string) {
  await requireAuth();

  try {
    await prisma.bead.delete({ where: { id } });
    revalidatePath("/supplies");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const };
  } catch (error) {
    console.error("deleteBead error:", error);
    return { success: false as const, error: "Failed to delete bead" };
  }
}

export async function getBeads() {
  await requireAuth();

  return prisma.bead.findMany({
    include: { brand: true },
    orderBy: { productCode: "asc" },
  });
}

export async function createSpecialtyItem(formData: SpecialtyItemInput) {
  await requireAuth();
  let productCode = "";
  let resolvedBrandId = "";

  try {
    const validated = specialtyItemSchema.parse(formData);
    productCode = validated.productCode;
    resolvedBrandId = await resolveDefaultBrandId(validated.brandId, "SPECIALTY");
    const specialtyItem = await prisma.specialtyItem.create({
      data: { ...validated, brandId: resolvedBrandId },
    });
    revalidatePath("/supplies");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const, specialtyItem };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    if (isDuplicateKeyError(error)) {
      return {
        success: false as const,
        error: await duplicateCodeRefusal("specialty item", productCode, resolvedBrandId),
      };
    }
    console.error("createSpecialtyItem error:", error);
    return {
      success: false as const,
      error: "Failed to create specialty item",
    };
  }
}

export async function updateSpecialtyItem(id: string, formData: SpecialtyItemInput) {
  await requireAuth();

  try {
    const validated = specialtyItemSchema.parse(formData);
    const specialtyItem = await prisma.specialtyItem.update({
      where: { id },
      data: validated,
    });
    revalidatePath("/supplies");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const, specialtyItem };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    if (isDuplicateKeyError(error)) {
      return {
        success: false as const,
        error: "A specialty item with that code already exists for this brand",
      };
    }
    console.error("updateSpecialtyItem error:", error);
    return {
      success: false as const,
      error: "Failed to update specialty item",
    };
  }
}

export async function deleteSpecialtyItem(id: string) {
  await requireAuth();

  try {
    await prisma.specialtyItem.delete({ where: { id } });
    revalidatePath("/supplies");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const };
  } catch (error) {
    console.error("deleteSpecialtyItem error:", error);
    return {
      success: false as const,
      error: "Failed to delete specialty item",
    };
  }
}

export async function getSpecialtyItems() {
  await requireAuth();

  return prisma.specialtyItem.findMany({
    include: { brand: true },
    orderBy: { productCode: "asc" },
  });
}

/**
 * Why the brand form's lines cannot be saved, or the writes they make. Every line the brand has
 * is checked against every line sent, so a name the form left out still counts.
 */
type LinePlan =
  | { refusal: string }
  | {
      updates: { id: string; data: Omit<ThreadLineValidated, "id"> }[];
      creates: Omit<ThreadLineValidated, "id">[];
      reworkLineIds: string[];
    };

function planLineWrites(
  saved: (SkeinLine & { id: string; name: string })[],
  sent: ThreadLineValidated[],
): LinePlan {
  const savedById = new Map(saved.map((line) => [line.id, line]));
  if (sent.some((line) => line.id !== undefined && !savedById.has(line.id))) {
    return {
      refusal:
        "One of these lines isn't this brand's any more. Close the form, reopen it and try again.",
    };
  }
  const sentById = new Map(sent.flatMap((line) => (line.id ? [[line.id, line] as const] : [])));
  const names = [
    ...saved.map((line) => sentById.get(line.id)?.name ?? line.name),
    ...sent.filter((line) => line.id === undefined).map((line) => line.name),
  ];
  const duplicate = duplicateLineNameMessage(names);
  if (duplicate) return { refusal: duplicate };

  const updates: { id: string; data: Omit<ThreadLineValidated, "id"> }[] = [];
  const creates: Omit<ThreadLineValidated, "id">[] = [];
  const reworkLineIds: string[] = [];
  for (const { id, ...data } of sent) {
    const current = id === undefined ? undefined : savedById.get(id);
    // Every sent id is one of the brand's, checked above, so a line with no saved match is new
    if (!current) {
      creates.push(data);
      continue;
    }
    const skeinChanged = !sameSkeinLine(current, data);
    if (skeinChanged) reworkLineIds.push(current.id);
    if (skeinChanged || current.name !== data.name) updates.push({ id: current.id, data });
  }
  return { updates, creates, reworkLineIds };
}

/**
 * The brand form's first refused box, naming the line it belongs to: one alert sits under every
 * line, and Kreinik alone has several.
 */
function brandFormMessage(error: z.ZodError, formData: SupplyBrandInput): string {
  const [issue] = error.issues;
  const [field, index] = issue.path;
  if (field !== "lines" || typeof index !== "number" || issue.path.length < 3) {
    return issue.message;
  }
  const name = formData.lines?.[index]?.name.trim();
  return `On the ${name ? `"${name}" line` : "line with no name"}: ${issue.message}`;
}

/**
 * Two of a brand's lines trading names fail on the database's unique name, since each rename is
 * written while the other still holds its old name. Rare enough to refuse with a way through.
 */
const LINE_NAME_TRADE =
  "Two lines can't trade names in one save. Give one a new name first, save, then finish.";

/** A save that reworks DMC's floss line reads every calculated DMC need in every project. */
const LINE_REWORK_TIMEOUT_MS = 30_000;

export async function createSupplyBrand(formData: SupplyBrandInput) {
  await requireAuth();

  try {
    const { lines, ...validated } = supplyBrandSchema.parse(formData);
    // A thread brand always has a line to file threads on: the form's, or one blank and unknown
    const threadLines =
      lines && lines.length > 0
        ? lines.map(({ id: _id, ...line }) => line)
        : { skeinLengthMm: null, strandStructure: null, cutLengthInches: null };
    const brand = await prisma.supplyBrand.create({
      data:
        validated.supplyType === "THREAD"
          ? { ...validated, threadLines: { create: threadLines } }
          : validated,
    });
    revalidatePath("/supplies");
    revalidatePath("/supplies/brands");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const, brand };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: brandFormMessage(error, formData) };
    }
    if (isDuplicateKeyError(error)) {
      return {
        success: false as const,
        error: "A brand with that name already exists",
      };
    }
    console.error("createSupplyBrand error:", error);
    return { success: false as const, error: "Failed to create brand" };
  }
}

/**
 * Saves a brand and, when the brand form sends them, its thread lines. A line whose length,
 * strand structure or cut changed has every calculated need on it worked out again, in the same
 * transaction; a rename alone moves no figure.
 */
export async function updateSupplyBrand(id: string, formData: SupplyBrandInput) {
  await requireAuth();

  let writingLines = false;
  try {
    const { lines, ...validated } = supplyBrandSchema.parse(formData);
    const saved = await prisma.$transaction(
      async (tx) => {
        // Every check is made before the first write, so a refusal leaves the brand as it was
        let plan: LinePlan | null = null;
        if (lines) {
          const savedLines = await tx.threadLine.findMany({
            where: { brandId: id },
            select: THREAD_LINE_FIELDS,
          });
          plan = planLineWrites(savedLines, lines);
          if ("refusal" in plan) return plan;
        }
        const brand = await tx.supplyBrand.update({ where: { id }, data: validated });
        if (!plan) return { brand, linesWritten: false };
        writingLines = true;
        for (const { id: lineId, data } of plan.updates) {
          await tx.threadLine.update({ where: { id: lineId }, data });
        }
        for (const data of plan.creates) {
          await tx.threadLine.create({ data: { brandId: id, ...data } });
        }
        await reworkLineNeeds(tx, plan.reworkLineIds);
        return { brand, linesWritten: plan.updates.length + plan.creates.length > 0 };
      },
      { timeout: LINE_REWORK_TIMEOUT_MS },
    );
    if ("refusal" in saved) return { success: false as const, error: saved.refusal };
    revalidatePath("/supplies");
    revalidatePath("/supplies/brands");
    if (saved.linesWritten) {
      // A line's name shows in thread labels, and its length in every need worked out from it
      revalidatePath("/charts");
      revalidatePath("/shopping");
    }
    revalidateTag("stats", { expire: 0 });
    return { success: true as const, brand: saved.brand };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: brandFormMessage(error, formData) };
    }
    if (isDuplicateKeyError(error)) {
      return {
        success: false as const,
        error: writingLines ? LINE_NAME_TRADE : "A brand with that name already exists",
      };
    }
    console.error("updateSupplyBrand error:", error);
    return { success: false as const, error: "Failed to update brand" };
  }
}

export async function deleteSupplyBrand(id: string) {
  await requireAuth();

  try {
    // The database refuses to delete a brand that still holds supplies, so say why rather than
    // let the refusal surface as a bare failure
    const held = await prisma.supplyBrand.findUnique({
      where: { id },
      select: { _count: { select: { threads: true, beads: true, specialtyItems: true } } },
    });
    const itemCount = held
      ? held._count.threads + held._count.beads + held._count.specialtyItems
      : 0;
    if (itemCount > 0) {
      return { success: false as const, error: brandStillHoldsSupplies(itemCount) };
    }
    await prisma.supplyBrand.delete({ where: { id } });
    revalidatePath("/supplies");
    revalidatePath("/supplies/brands");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const };
  } catch (error) {
    console.error("deleteSupplyBrand error:", error);
    return { success: false as const, error: "Failed to delete brand" };
  }
}

export async function getSupplyBrands() {
  await requireAuth();

  return prisma.supplyBrand.findMany({
    include: {
      _count: { select: { threads: true, beads: true, specialtyItems: true } },
      threadLines: { select: THREAD_LINE_FIELDS, orderBy: [{ createdAt: "asc" }, { name: "asc" }] },
    },
    orderBy: { name: "asc" },
  });
}

export async function addThreadToProject(formData: ProjectThreadInput) {
  const user = await requireAuth();

  try {
    const validated = projectThreadSchema.parse(formData);

    // Verify project ownership
    const project = await prisma.project.findUnique({
      where: { id: validated.projectId },
      select: { userId: true },
    });
    if (!project || project.userId !== user.id) {
      return { success: false as const, error: "Project not found" };
    }

    const { projectId, threadId, stitchCount, quantityRequired, isNeedOverridden } = validated;
    const line = await prisma.projectThread.findUnique({
      where: { projectId_threadId: { projectId, threadId } },
      select: { id: true, notInUse: true },
    });
    const isTyped = stitchCount > 0 || isNeedOverridden;
    // Unticked on a shared project, it kept its stitches and its have; what she types now is newer
    const record = line?.notInUse
      ? await prisma.projectThread.update({
          where: { id: line.id },
          data: {
            notInUse: false,
            ...(isTyped && { stitchCount, quantityRequired, isNeedOverridden }),
          },
        })
      : await prisma.projectThread.create({ data: validated });
    revalidatePath("/charts");
    revalidatePath("/shopping");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const, record };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    if (isDuplicateKeyError(error)) {
      return {
        success: false as const,
        error: "This thread is already linked to this project",
      };
    }
    console.error("addThreadToProject error:", error);
    return {
      success: false as const,
      error: "Failed to add thread to project",
    };
  }
}

export async function addBeadToProject(formData: ProjectBeadInput) {
  const user = await requireAuth();

  try {
    const validated = projectBeadSchema.parse(formData);

    // Verify project ownership
    const project = await prisma.project.findUnique({
      where: { id: validated.projectId },
      select: { userId: true },
    });
    if (!project || project.userId !== user.id) {
      return { success: false as const, error: "Project not found" };
    }

    const { projectId, beadId, quantityRequired } = validated;
    const line = await prisma.projectBead.findUnique({
      where: { projectId_beadId: { projectId, beadId } },
      select: { id: true, notInUse: true },
    });
    // As for a thread: 1 is what an add starts at, so only more is a need she typed
    const record = line?.notInUse
      ? await prisma.projectBead.update({
          where: { id: line.id },
          data: { notInUse: false, ...(quantityRequired > 1 && { quantityRequired }) },
        })
      : await prisma.projectBead.create({ data: validated });
    revalidatePath("/charts");
    revalidatePath("/shopping");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const, record };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    if (isDuplicateKeyError(error)) {
      return {
        success: false as const,
        error: "This bead is already linked to this project",
      };
    }
    console.error("addBeadToProject error:", error);
    return {
      success: false as const,
      error: "Failed to add bead to project",
    };
  }
}

export async function addSpecialtyToProject(formData: ProjectSpecialtyInput) {
  const user = await requireAuth();

  try {
    const validated = projectSpecialtySchema.parse(formData);

    // Verify project ownership
    const project = await prisma.project.findUnique({
      where: { id: validated.projectId },
      select: { userId: true },
    });
    if (!project || project.userId !== user.id) {
      return { success: false as const, error: "Project not found" };
    }

    const { projectId, specialtyItemId, quantityRequired } = validated;
    const line = await prisma.projectSpecialty.findUnique({
      where: { projectId_specialtyItemId: { projectId, specialtyItemId } },
      select: { id: true, notInUse: true },
    });
    // As for a thread: 1 is what an add starts at, so only more is a need she typed
    const record = line?.notInUse
      ? await prisma.projectSpecialty.update({
          where: { id: line.id },
          data: { notInUse: false, ...(quantityRequired > 1 && { quantityRequired }) },
        })
      : await prisma.projectSpecialty.create({ data: validated });
    revalidatePath("/charts");
    revalidatePath("/shopping");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const, record };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    if (isDuplicateKeyError(error)) {
      return {
        success: false as const,
        error: "This item is already linked to this project",
      };
    }
    console.error("addSpecialtyToProject error:", error);
    return {
      success: false as const,
      error: "Failed to add specialty item to project",
    };
  }
}

/** Answers with the have it saved where projects share it, which can be less than was typed. */
export async function updateProjectSupplyQuantity(
  id: string,
  type: "thread" | "bead" | "specialty",
  formData: UpdateQuantityInput,
): Promise<{ success: true; have?: number } | { success: false; error: string }> {
  const user = await requireAuth();

  try {
    // Each write below names its fields: a spread hides a thread-only field from the type check
    const { quantityRequired, quantityAcquired, stitchCount, isNeedOverridden } =
      updateQuantitySchema.parse(formData);
    // Set where the project shares, whose have may be held to less than was typed
    let savedHave: number | undefined;

    // Verify ownership before updating
    if (type === "thread") {
      const record = await prisma.projectThread.findUnique({
        where: { id },
        select: {
          projectId: true,
          project: { select: { userId: true, groupId: true } },
          thread: {
            select: {
              line: {
                select: { skeinLengthMm: true, strandStructure: true, cutLengthInches: true },
              },
            },
          },
        },
      });
      if (!record || record.project.userId !== user.id) {
        return { success: false as const, error: "Supply not found" };
      }
      // Unknown is the calculator's answer for a line missing a length, strands or a cut, never
      // the client's to give for a line that has all three. The app sends it only from a page
      // loaded before the line got its figures, so the way out is a reload
      if (quantityRequired === null && isKnownSkeinLine(record.thread.line)) {
        return {
          success: false as const,
          error:
            "This thread's line now has a length, strands and a cut, so its need can be worked out. Reload the page, then enter the stitch count again.",
        };
      }
      const { groupId } = record.project;
      // The need may now be the parts' to give, and the page could be older than their stitches
      const isReworked = stitchCount === 0 || isNeedOverridden === false;
      const write = async (db: Prisma.TransactionClient, have?: number) => {
        const data = { quantityRequired, quantityAcquired: have, stitchCount, isNeedOverridden };
        await db.projectThread.update({ where: { id }, data });
        if (isReworked) await reworkNeedFromParts(db, record.projectId, id);
      };
      if (groupId && quantityAcquired !== undefined) {
        savedHave = await prisma.$transaction(async (tx) => {
          await holdProject(tx, record.projectId);
          return saveLineHave(
            tx,
            user.id,
            groupId,
            { kind: type, id, have: quantityAcquired },
            () => write(tx),
          );
        });
      } else if (isReworked) {
        await prisma.$transaction(async (tx) => {
          await holdProject(tx, record.projectId);
          await write(tx, quantityAcquired);
        });
      } else {
        await write(prisma, quantityAcquired);
      }
    } else {
      // A bead or specialty item has no line to be unknown about: its need is always a number
      if (quantityRequired === null) {
        return {
          success: false as const,
          error: "Only a thread's need can be unknown — enter how many you need.",
        };
      }
      if (stitchCount !== undefined || isNeedOverridden !== undefined) {
        return {
          success: false as const,
          error: "Only a thread line has a stitch count or a typed need.",
        };
      }
      if (type === "bead") {
        const record = await prisma.projectBead.findUnique({
          where: { id },
          select: { project: { select: { userId: true, groupId: true } } },
        });
        if (!record || record.project.userId !== user.id) {
          return { success: false as const, error: "Supply not found" };
        }
        const { groupId } = record.project;
        if (groupId && quantityAcquired !== undefined) {
          savedHave = await prisma.$transaction((tx) =>
            saveLineHave(tx, user.id, groupId, { kind: type, id, have: quantityAcquired }, () =>
              tx.projectBead.update({ where: { id }, data: { quantityRequired } }),
            ),
          );
        } else {
          await prisma.projectBead.update({
            where: { id },
            data: { quantityRequired, quantityAcquired },
          });
        }
      } else {
        const record = await prisma.projectSpecialty.findUnique({
          where: { id },
          select: { project: { select: { userId: true, groupId: true } } },
        });
        if (!record || record.project.userId !== user.id) {
          return { success: false as const, error: "Supply not found" };
        }
        const { groupId } = record.project;
        if (groupId && quantityAcquired !== undefined) {
          savedHave = await prisma.$transaction((tx) =>
            saveLineHave(tx, user.id, groupId, { kind: type, id, have: quantityAcquired }, () =>
              tx.projectSpecialty.update({ where: { id }, data: { quantityRequired } }),
            ),
          );
        } else {
          await prisma.projectSpecialty.update({
            where: { id },
            data: { quantityRequired, quantityAcquired },
          });
        }
      }
    }

    revalidatePath("/charts");
    revalidatePath("/shopping");
    revalidateTag("stats", { expire: 0 });
    return { success: true, have: savedHave };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    console.error("updateProjectSupplyQuantity error:", error);
    return {
      success: false as const,
      error: "Failed to update supply quantity",
    };
  }
}

export async function removeProjectThread(id: string) {
  const user = await requireAuth();

  try {
    const record = await prisma.projectThread.findUnique({
      where: { id },
      select: { project: { select: { userId: true, groupId: true } } },
    });
    if (!record || record.project.userId !== user.id) {
      return { success: false as const, error: "Supply not found" };
    }

    const { groupId } = record.project;
    if (groupId) {
      await prisma.$transaction((tx) =>
        removeFromOne(tx, user.id, groupId, { kind: "thread", id }),
      );
    } else {
      await prisma.projectThread.delete({ where: { id } });
    }
    revalidatePath("/charts");
    revalidatePath("/shopping");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const };
  } catch (error) {
    console.error("removeProjectThread error:", error);
    return {
      success: false as const,
      error: "Failed to remove thread from project",
    };
  }
}

export async function removeProjectBead(id: string) {
  const user = await requireAuth();

  try {
    const record = await prisma.projectBead.findUnique({
      where: { id },
      select: { project: { select: { userId: true, groupId: true } } },
    });
    if (!record || record.project.userId !== user.id) {
      return { success: false as const, error: "Supply not found" };
    }

    const { groupId } = record.project;
    if (groupId) {
      await prisma.$transaction((tx) => removeFromOne(tx, user.id, groupId, { kind: "bead", id }));
    } else {
      await prisma.projectBead.delete({ where: { id } });
    }
    revalidatePath("/charts");
    revalidatePath("/shopping");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const };
  } catch (error) {
    console.error("removeProjectBead error:", error);
    return {
      success: false as const,
      error: "Failed to remove bead from project",
    };
  }
}

export async function removeProjectSpecialty(id: string) {
  const user = await requireAuth();

  try {
    const record = await prisma.projectSpecialty.findUnique({
      where: { id },
      select: { project: { select: { userId: true, groupId: true } } },
    });
    if (!record || record.project.userId !== user.id) {
      return { success: false as const, error: "Supply not found" };
    }

    const { groupId } = record.project;
    if (groupId) {
      await prisma.$transaction((tx) =>
        removeFromOne(tx, user.id, groupId, { kind: "specialty", id }),
      );
    } else {
      await prisma.projectSpecialty.delete({ where: { id } });
    }
    revalidatePath("/charts");
    revalidatePath("/shopping");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const };
  } catch (error) {
    console.error("removeProjectSpecialty error:", error);
    return {
      success: false as const,
      error: "Failed to remove specialty item from project",
    };
  }
}

export async function getProjectSupplies(projectId: string) {
  const user = await requireAuth();

  if (!(await findOwnedProject(projectId, user.id))) {
    return { threads: [], beads: [], specialty: [] };
  }

  // A new chart's supplies are all saved in one moment, so the id, which also counts up, keeps the
  // order they were added in
  const orderAdded = [{ createdAt: "asc" as const }, { id: "asc" as const }];

  const [threads, beads, specialty] = await Promise.all([
    prisma.projectThread.findMany({
      where: { projectId },
      include: { thread: { include: { brand: true, line: true } } },
      orderBy: orderAdded,
    }),
    prisma.projectBead.findMany({
      where: { projectId },
      include: { bead: { include: { brand: true } } },
      orderBy: orderAdded,
    }),
    prisma.projectSpecialty.findMany({
      where: { projectId },
      include: { specialtyItem: { include: { brand: true } } },
      orderBy: orderAdded,
    }),
  ]);

  return { threads, beads, specialty };
}

export async function createAndAddThread(formData: CreateAndAddThreadInput) {
  const user = await requireAuth();
  let validatedCode = "";
  let brandId = "";

  try {
    const validated = createAndAddThreadSchema.parse(formData);

    // Verify project ownership
    const project = await prisma.project.findUnique({
      where: { id: validated.projectId },
      select: { userId: true },
    });
    if (!project || project.userId !== user.id) {
      return { success: false as const, error: "Project not found" };
    }

    validatedCode = validated.colorCode;
    brandId = validated.brandId;
    const result = await prisma.$transaction(async (tx) => {
      brandId = await resolveDefaultBrandId(validated.brandId, "THREAD", tx);
      const resolved = await resolveThreadLine(tx, brandId, validated.lineId);
      if ("refusal" in resolved) return resolved;
      const thread = await tx.thread.create({
        data: {
          colorCode: validated.colorCode || NO_CODE,
          colorName: validated.name,
          hexColor: validated.hexColor,
          brandId,
          lineId: resolved.line.id,
          colorFamily: validated.colorFamily,
        },
        include: { brand: true },
      });
      // No stitch count yet, so the need starts at 1 on every line, known or not
      const link = await tx.projectThread.create({
        data: {
          projectId: validated.projectId,
          threadId: thread.id,
          stitchCount: 0,
          quantityRequired: 1,
          quantityAcquired: 0,
        },
      });
      return { record: { thread: { ...thread, line: resolved.line }, link } };
    });
    if ("refusal" in result) return { success: false as const, error: result.refusal };

    revalidatePath("/charts");
    revalidatePath("/shopping");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const, record: result.record };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    if (isDuplicateKeyError(error)) {
      return {
        success: false as const,
        error: await duplicateCodeRefusal("thread", validatedCode, brandId),
      };
    }
    console.error("createAndAddThread error:", error);
    return { success: false as const, error: "Failed to create and add thread" };
  }
}

export async function createAndAddBead(formData: CreateAndAddBeadInput) {
  const user = await requireAuth();
  let validatedCode = "";
  let resolvedBrandId = "";

  try {
    const validated = createAndAddBeadSchema.parse(formData);

    // Verify project ownership
    const project = await prisma.project.findUnique({
      where: { id: validated.projectId },
      select: { userId: true },
    });
    if (!project || project.userId !== user.id) {
      return { success: false as const, error: "Project not found" };
    }

    validatedCode = validated.code;
    resolvedBrandId = await resolveDefaultBrandId(validated.brandId, "BEAD");

    const result = await prisma.$transaction(async (tx) => {
      const bead = await tx.bead.create({
        data: {
          productCode: validated.code || NO_CODE,
          colorName: validated.name,
          hexColor: DEFAULT_SUPPLY_HEX,
          brandId: resolvedBrandId,
          colorFamily: validated.colorFamily,
        },
        include: { brand: true },
      });
      const link = await tx.projectBead.create({
        data: {
          projectId: validated.projectId,
          beadId: bead.id,
          quantityRequired: 1,
          quantityAcquired: 0,
        },
      });
      return { bead, link };
    });

    revalidatePath("/charts");
    revalidatePath("/shopping");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const, record: result };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    if (isDuplicateKeyError(error)) {
      return {
        success: false as const,
        error: await duplicateCodeRefusal("bead", validatedCode, resolvedBrandId),
      };
    }
    console.error("createAndAddBead error:", error);
    return { success: false as const, error: "Failed to create and add bead" };
  }
}

export async function createAndAddSpecialty(formData: CreateAndAddSpecialtyInput) {
  const user = await requireAuth();
  let validatedCode = "";
  let resolvedBrandId = "";

  try {
    const validated = createAndAddSpecialtySchema.parse(formData);

    // Verify project ownership
    const project = await prisma.project.findUnique({
      where: { id: validated.projectId },
      select: { userId: true },
    });
    if (!project || project.userId !== user.id) {
      return { success: false as const, error: "Project not found" };
    }

    validatedCode = validated.code;
    resolvedBrandId = await resolveDefaultBrandId(validated.brandId, "SPECIALTY");

    const result = await prisma.$transaction(async (tx) => {
      const item = await tx.specialtyItem.create({
        data: {
          productCode: validated.code || NO_CODE,
          colorName: validated.name,
          hexColor: DEFAULT_SUPPLY_HEX,
          brandId: resolvedBrandId,
        },
        include: { brand: true },
      });
      const link = await tx.projectSpecialty.create({
        data: {
          projectId: validated.projectId,
          specialtyItemId: item.id,
          quantityRequired: 1,
          quantityAcquired: 0,
        },
      });
      return { item, link };
    });

    revalidatePath("/charts");
    revalidatePath("/shopping");
    revalidateTag("stats", { expire: 0 });
    return { success: true as const, record: result };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false as const, error: firstValidationMessage(error) };
    }
    if (isDuplicateKeyError(error)) {
      return {
        success: false as const,
        error: await duplicateCodeRefusal("specialty item", validatedCode, resolvedBrandId),
      };
    }
    console.error("createAndAddSpecialty error:", error);
    return { success: false as const, error: "Failed to create and add specialty item" };
  }
}
