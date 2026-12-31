import { z } from "zod";
import { parseStorageKey, PICTURE_NOT_ON_PART_ERROR } from "@/lib/validations/upload";
import { optionalDateBox, tooLong, wholeNumber } from "@/lib/validations/fields";

/** The text limit, exported so a name box stops at the same length its schema does. */
export const MAX_PART_NAME_LENGTH = 200;

/** A bound on one request, not on a project: more can be added after. */
export const MAX_PARTS_PER_ADD = 100;
export const TOO_MANY_PARTS = `You can add up to ${MAX_PARTS_PER_ADD} parts at a time`;

const partId = (message?: string) => z.string(message).trim().min(1, message).max(64, message);

export const partIdSchema = partId();

const partName = z
  .string()
  .trim()
  .min(1, "Every part needs a name")
  .max(MAX_PART_NAME_LENGTH, tooLong("Name", MAX_PART_NAME_LENGTH));

const figure = (box: string) => wholeNumber(box).min(0, `${box} can't be below zero.`).nullable();

/** A figure that may be left empty. 0 is no figure either, and the database refuses it. */
const optionalFigure = (box: string) =>
  figure(box)
    .default(null)
    .transform((value) => value || null);

/** The same, but left out stays `undefined`: the action keeps what is saved. */
const optionalFigureKeptWhenLeftOut = (box: string) =>
  figure(box)
    .optional()
    .transform((value) => (value === undefined ? undefined : value || null));

export const partSchema = z.object({
  name: partName,
  stitchCount: optionalFigure("Stitch count"),
  stitchesWide: optionalFigure("Width"),
  stitchesHigh: optionalFigure("Height"),
});

/** A bound on one request, not on a part: more can be given after. */
export const MAX_FILES_PER_SAVE = 100;
export const TOO_MANY_FILES = `You can add up to ${MAX_FILES_PER_SAVE} files at a time`;

const NO_FILES = "Pick at least one file";

const chartFileIds = z.array(partIdSchema).max(MAX_FILES_PER_SAVE, TOO_MANY_FILES);

/** Files already on the chart, to give to a part. */
export const givePartFilesSchema = z.object({
  fileIds: chartFileIds.min(1, NO_FILES),
});

/** Files already on the chart, each with the part it goes to. */
export const giveFilesToPartsSchema = z.object({
  gifts: z
    .array(z.object({ partId: partIdSchema, fileId: partIdSchema }))
    .min(1, NO_FILES)
    .max(MAX_FILES_PER_SAVE, TOO_MANY_FILES),
});

/** A bound on one request, far past any project's colours */
const MAX_COLOURS_PER_SAVE = 1000;

/** Colours by their row on the project's supply list: a thread's, a bead's or a specialty item's. */
const projectSupplyIds = z
  .array(partIdSchema)
  .max(MAX_COLOURS_PER_SAVE, "You can tick up to 1,000 colours at a time")
  .default([]);

export const partStitchesSchema = optionalFigure("Stitches");

/** The stitches typed for a part's threads: null takes one back. */
const colourStitches = z
  .array(z.object({ colourId: partIdSchema, stitchCount: partStitchesSchema }))
  .max(MAX_COLOURS_PER_SAVE, "You can count up to 1,000 colours at a time")
  .default([]);

/** What she changed, never the whole list, for the reason `updatePartSchema` gives. */
export const changePartColoursSchema = z.object({
  colourIds: projectSupplyIds,
  untickedColourIds: projectSupplyIds,
  stitches: colourStitches,
});

/** A new part, the files on the chart that are its pattern, and the project's colours it uses. */
export const addPartSchema = partSchema.extend({
  fileIds: chartFileIds.default([]),
  colourIds: projectSupplyIds,
});

const pictureKey = z
  .string(PICTURE_NOT_ON_PART_ERROR)
  .refine((key) => parseStorageKey(key)?.category === "parts", PICTURE_NOT_ON_PART_ERROR);

/** What a save says of the picture: a new one, null to take it off, or nothing to leave it alone. */
const pictureChange = pictureKey.nullable().optional();

/** The picture she just uploaded, in place of any the part has. */
export const changePartPictureSchema = z.object({ pictureKey });

/**
 * A part's changes. A name or figure left out keeps what is saved, and the files and colours are what
 * she gave and took away, never the whole list, so a page gone stale cannot undo what another tab did.
 */
export const updatePartSchema = addPartSchema.extend({
  name: partName.optional(),
  stitchCount: optionalFigureKeptWhenLeftOut("Stitch count"),
  stitchesWide: optionalFigureKeptWhenLeftOut("Width"),
  stitchesHigh: optionalFigureKeptWhenLeftOut("Height"),
  takenFileIds: chartFileIds.default([]),
  untickedColourIds: projectSupplyIds,
  stitches: colourStitches,
  pictureKey: pictureChange,
});

export const addPartsSchema = z.object({
  names: z.array(partName).min(1, "Add at least one part").max(MAX_PARTS_PER_ADD, TOO_MANY_PARTS),
});

const PICK_A_PLACE = "Pick where it should go";

/** A part's new place: straight after another part, or null for the front. */
export const movePartSchema = z.object({
  afterPartId: partId(PICK_A_PLACE).nullable(),
});

/** The day she finished it, which can be left blank. */
const finishDay = z.object({ finishDate: optionalDateBox("Finish date") });

/**
 * One part finished, with her photo of it when she adds one: it takes the picture's place.
 * `changesDate` says she was looking at a part already finished, and is giving it another day.
 */
export const finishPartSchema = finishDay.extend({
  pictureKey: pictureChange,
  changesDate: z.boolean().default(false),
});

/** A bound on one request, far past any project's parts */
const MAX_PARTS_PER_FINISH = 1000;

/** Several parts finished on one day, or on no day she remembers. */
export const finishPartsSchema = finishDay.extend({
  partIds: z
    .array(partIdSchema)
    .min(1, "Pick at least one part")
    .max(MAX_PARTS_PER_FINISH, "You can finish up to 1,000 parts at a time"),
});

/** The day she finished the whole project, which can be left blank. */
export const finishProjectSchema = finishDay;

/** The two figures the notice showed, so a page gone stale never settles a different pair. */
export const seenCountsSchema = z.object({
  ownCount: wholeNumber("Stitch count").min(1, "Stitch count must be at least 1"),
  partsSum: wholeNumber("The parts' sum").min(1, "The parts' sum must be at least 1"),
});

export type PartInput = z.input<typeof partSchema>;
export type AddPartInput = z.input<typeof addPartSchema>;
export type UpdatePartInput = z.input<typeof updatePartSchema>;
export type GivePartFilesInput = z.input<typeof givePartFilesSchema>;
export type GiveFilesToPartsInput = z.input<typeof giveFilesToPartsSchema>;
export type ChangePartColoursInput = z.input<typeof changePartColoursSchema>;
export type ChangePartPictureInput = z.input<typeof changePartPictureSchema>;
export type AddPartsInput = z.input<typeof addPartsSchema>;
export type MovePartInput = z.input<typeof movePartSchema>;
export type FinishPartInput = z.input<typeof finishPartSchema>;
export type FinishPartsInput = z.input<typeof finishPartsSchema>;
export type FinishProjectInput = z.input<typeof finishProjectSchema>;
export type SeenCountsInput = z.input<typeof seenCountsSchema>;
